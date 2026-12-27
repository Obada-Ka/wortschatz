import { flushPromises, mount } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import type { Mock } from 'vitest'

import type { UserEntry, UserWord } from '@/domain/userData'
import type { Noun } from '@/domain/vocab'

import type { Dictionary } from '../dictionary'

import AddWordForm from './AddWordForm.vue'

const rechnung: Noun = {
  article: 'die',
  word: 'Rechnung',
  plural: 'Rechnungen',
  pluralOnly: false,
  meaning: 'bill, invoice',
  example: 'Ich bezahle die Rechnung.',
  translation: 'I pay the bill.'
}

const dictionary: Dictionary = {
  nouns: [rechnung],
  verbs: [
    {
      infinitive: 'einschlafen',
      meaning: 'to fall asleep',
      present: { ich: 'schlafe ein', er: 'schläft ein' },
      auxiliary: 'sein',
      participle: 'eingeschlafen',
      preterite: 'schlief ein',
      takes: [],
      tags: ['separable', 'irregular'],
      example: 'Ich schlafe schnell ein.'
    }
  ],
  words: [],
  expressions: []
}

function button(wrapper: VueWrapper, label: string): DOMWrapper<HTMLButtonElement> {
  const found = wrapper.findAll('button').find((candidate) => candidate.text().trim() === label)
  if (found === undefined) throw new Error(`No button "${label}"`)
  return found
}

// `get` returns a wrapper without `exists`, because it throws when nothing matches.
type InputWrapper = Omit<DOMWrapper<HTMLInputElement>, 'exists'>

const field = (wrapper: VueWrapper, key: string): InputWrapper =>
  wrapper.get<HTMLInputElement>(`input[id$="-${key}"]`)

const mounted: VueWrapper[] = []
afterEach(() => {
  mounted.splice(0).forEach((wrapper) => {
    wrapper.unmount()
  })
})

type SaveMock = Mock<(entry: UserEntry, id?: string) => Promise<void>>

function mountForm(
  existing: UserWord[] = [],
  initial?: UserWord
): { wrapper: VueWrapper; save: SaveMock } {
  const save: SaveMock = vi.fn(() => Promise.resolve())
  // Attached to the document: jsdom only submits a connected form when its submit button is clicked.
  const wrapper = mount(AddWordForm, {
    props: { dictionary, existing, save, initial },
    attachTo: document.body
  })
  mounted.push(wrapper)
  return { wrapper, save }
}

describe('AddWordForm', () => {
  it('asks for the article first, corrects a wrong guess and prefills the rest', async () => {
    const { wrapper, save } = mountForm()

    await field(wrapper, 'headword').setValue('Rech')
    await button(wrapper, 'die Rechnung').trigger('click')

    expect(wrapper.text()).toContain('der, die or das?')
    expect(wrapper.text()).not.toContain('Rechnungen')
    await button(wrapper, 'der').trigger('click')
    expect(wrapper.text()).toContain('Not quite: it is die Rechnung.')
    expect(wrapper.text()).toContain('Words ending in -ung are always die.')

    await button(wrapper, 'Continue').trigger('click')
    expect(field(wrapper, 'plural').element.value).toBe('Rechnungen')
    expect(field(wrapper, 'translation').element.value).toBe('I pay the bill.')

    await button(wrapper, 'Save word').trigger('click')
    await flushPromises()

    const entry = save.mock.calls.at(0)?.at(0) as UserEntry
    expect(entry).toMatchObject({ kind: 'noun', data: { article: 'die', word: 'Rechnung' } })
    expect(wrapper.text()).toContain('Saved: die Rechnung.')
    // The form is ready for the next word.
    expect(field(wrapper, 'headword').element.value).toBe('')
  })

  it('takes the learner’s article for a word the vocabulary does not know', async () => {
    const { wrapper, save } = mountForm()

    await field(wrapper, 'headword').setValue('Kaffeemaschine')
    await button(wrapper, 'Next').trigger('click')
    await button(wrapper, 'die').trigger('click')
    expect(wrapper.text()).toContain('You chose die Kaffeemaschine.')
    expect(wrapper.text()).toContain('Words ending in -e are usually die.')

    await button(wrapper, 'Continue').trigger('click')
    await field(wrapper, 'meaning').setValue('coffee machine')
    await field(wrapper, 'example').setValue('Die Kaffeemaschine ist kaputt.')
    await button(wrapper, 'Save word').trigger('click')
    await flushPromises()

    expect(save.mock.calls.at(0)?.at(0)).toEqual({
      kind: 'noun',
      data: {
        article: 'die',
        word: 'Kaffeemaschine',
        plural: null,
        pluralOnly: false,
        meaning: 'coffee machine',
        example: 'Die Kaffeemaschine ist kaputt.'
      }
    })
  })

  it('prefills verb forms and lists missing fields in plain words', async () => {
    const { wrapper, save } = mountForm()
    await button(wrapper, 'Verb').trigger('click')

    await field(wrapper, 'headword').setValue('einschlafen')
    await button(wrapper, 'Next').trigger('click')
    expect(field(wrapper, 'participle').element.value).toBe('eingeschlafen')

    await field(wrapper, 'meaning').setValue('')
    await button(wrapper, 'Save word').trigger('click')
    expect(wrapper.text()).toContain('Please add the meaning.')
    expect(save).not.toHaveBeenCalled()
  })

  it('warns before adding a word that is already in the list', async () => {
    const existing: UserWord = {
      id: '00000000-0000-4000-8000-000000000001',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
      entry: { kind: 'noun', data: rechnung }
    }
    const { wrapper } = mountForm([existing])

    await field(wrapper, 'headword').setValue('Rechnung')
    await button(wrapper, 'Next').trigger('click')
    await button(wrapper, 'die').trigger('click')
    await button(wrapper, 'Continue').trigger('click')

    expect(wrapper.text()).toContain('This word is already in your list.')
    expect(button(wrapper, 'Save word').element.disabled).toBe(true)
  })

  it('edits an existing word without the guessing step', async () => {
    const word: UserWord = {
      id: '00000000-0000-4000-8000-000000000002',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
      entry: {
        kind: 'word',
        data: { word: 'fröhlich', meaning: 'happy', example: 'Sie ist fröhlich.' }
      }
    }
    const { wrapper, save } = mountForm([word], word)

    expect(wrapper.text()).toContain('Edit word')
    await field(wrapper, 'meaning').setValue('cheerful')
    await button(wrapper, 'Save changes').trigger('click')
    await flushPromises()

    expect(save).toHaveBeenCalledWith(
      {
        kind: 'word',
        data: { word: 'fröhlich', meaning: 'cheerful', example: 'Sie ist fröhlich.' }
      },
      word.id
    )
    await button(wrapper, 'Cancel').trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })
})

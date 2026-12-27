import { mount } from '@vue/test-utils'

import type { UserWord } from '@/domain/userData'

import MyWordsList from './MyWordsList.vue'

const words: UserWord[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
    entry: {
      kind: 'noun',
      data: {
        article: 'die',
        word: 'Rechnung',
        plural: 'Rechnungen',
        pluralOnly: false,
        meaning: 'bill',
        example: 'Ich bezahle die Rechnung.',
        translation: 'I pay the bill.'
      }
    }
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    entry: {
      kind: 'verb',
      data: {
        infinitive: 'einschlafen',
        meaning: 'to fall asleep',
        present: { ich: 'schlafe ein', er: 'schläft ein' },
        auxiliary: 'sein',
        participle: 'eingeschlafen',
        preterite: 'schlief ein',
        takes: [],
        tags: [],
        example: 'Ich schlafe schnell ein.'
      }
    }
  }
]

describe('MyWordsList', () => {
  it('numbers the words and shows their grammar, meaning and example', () => {
    const wrapper = mount(MyWordsList, { props: { words } })
    const items = wrapper.findAll('li')

    expect(items.at(0)?.text()).toMatch(/^1\.\s*die\s+Rechnung/)
    expect(items.at(0)?.text()).toContain('Plural: Rechnungen')
    expect(items.at(0)?.text()).toContain('I pay the bill.')
    expect(items.at(1)?.text()).toMatch(/^2\.\s*einschlafen/)
    expect(items.at(1)?.text()).toContain(
      'schlafe ein · schläft ein · schlief ein · ist eingeschlafen'
    )
  })

  it('asks before deleting a word', async () => {
    const wrapper = mount(MyWordsList, { props: { words } })

    await wrapper.get('button[aria-label="Delete Rechnung"]').trigger('click')
    expect(wrapper.emitted('remove')).toBeUndefined()
    expect(wrapper.text()).toContain('Delete?')

    const yes = wrapper.findAll('button').find((candidate) => candidate.text() === 'Yes')
    await yes?.trigger('click')
    expect(wrapper.emitted('remove')).toEqual([[words[0]?.id]])
  })

  it('hands a word over for editing', async () => {
    const wrapper = mount(MyWordsList, { props: { words } })
    await wrapper.get('button[aria-label="Edit einschlafen"]').trigger('click')
    expect(wrapper.emitted('edit')).toEqual([[words[1]]])
  })
})

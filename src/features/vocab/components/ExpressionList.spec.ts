import { mount } from '@vue/test-utils'

import type { Expression } from '@/domain/vocab'

import ExpressionList from './ExpressionList.vue'

const expressions: Expression[] = [
  {
    expression: 'Will man …, muss man …',
    meaning: 'If you want to …, you have to …',
    example: 'Will man Deutsch lernen, muss man jeden Tag üben.',
    translation: 'If you want to learn German, you have to practise every day.'
  }
]

class FakeUtterance {
  text: string
  lang = ''
  rate = 1
  voice: SpeechSynthesisVoice | null = null
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ExpressionList audio', () => {
  it('plays the example in German and can stop it again', async () => {
    const synth = { speak: vi.fn(), cancel: vi.fn(), getVoices: vi.fn(() => []) }
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
    vi.stubGlobal('speechSynthesis', synth)
    const wrapper = mount(ExpressionList, { props: { expressions } })

    const button = wrapper.get('button[aria-label="Listen to the example in German"]')
    await button.trigger('click')

    const utterance = synth.speak.mock.calls.at(0)?.at(0) as FakeUtterance
    expect(utterance.text).toBe('Will man Deutsch lernen, muss man jeden Tag üben.')
    expect(utterance.lang).toBe('de-DE')
    expect(wrapper.get('button[aria-pressed="true"]').attributes('aria-label')).toBe(
      'Stop the audio'
    )

    await wrapper.get('button[aria-label="Stop the audio"]').trigger('click')
    expect(synth.speak).toHaveBeenCalledTimes(1)
    expect(wrapper.find('button[aria-pressed="true"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('hides the play button when the browser cannot speak', () => {
    const wrapper = mount(ExpressionList, { props: { expressions } })
    expect(wrapper.find('button').exists()).toBe(false)
    wrapper.unmount()
  })
})

import { pickGermanVoice, useSpeech } from './useSpeech'

const voice = (name: string, lang: string): SpeechSynthesisVoice =>
  ({ name, lang }) as unknown as SpeechSynthesisVoice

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

function stubSpeech(voices: SpeechSynthesisVoice[] = []) {
  const synth = { speak: vi.fn(), cancel: vi.fn(), getVoices: vi.fn(() => voices) }
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
  vi.stubGlobal('speechSynthesis', synth)
  return synth
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('pickGermanVoice', () => {
  it('prefers a natural-sounding de-DE voice', () => {
    const picked = pickGermanVoice([
      voice('Samantha', 'en-US'),
      voice('Anna', 'de-AT'),
      voice('Hedda', 'de-DE'),
      voice('Google Deutsch', 'de-DE')
    ])
    expect(picked?.name).toBe('Google Deutsch')
  })

  it('accepts underscore language tags and other German variants', () => {
    expect(pickGermanVoice([voice('Petra', 'de_CH')])?.name).toBe('Petra')
  })

  it('returns undefined when no German voice is installed', () => {
    expect(pickGermanVoice([voice('Samantha', 'en-US')])).toBeUndefined()
  })
})

describe('useSpeech', () => {
  it('is not supported when the browser has no speech synthesis', () => {
    expect(useSpeech().isSupported).toBe(false)
  })

  it('speaks German text slowly with the best German voice', () => {
    const synth = stubSpeech([voice('Samantha', 'en-US'), voice('Hedda', 'de-DE')])
    const speech = useSpeech()
    expect(speech.isSupported).toBe(true)

    speech.speak('Ich lerne Deutsch.', 'a')

    const utterance = synth.speak.mock.calls.at(0)?.at(0) as FakeUtterance
    expect(utterance.text).toBe('Ich lerne Deutsch.')
    expect(utterance.lang).toBe('de-DE')
    expect(utterance.rate).toBeLessThan(1)
    expect(utterance.voice?.name).toBe('Hedda')
    expect(speech.speakingId.value).toBe('a')

    utterance.onend?.()
    expect(speech.speakingId.value).toBeNull()
  })

  it('stops when the same item is played again', () => {
    const synth = stubSpeech()
    const speech = useSpeech()

    speech.speak('Guten Morgen.', 'a')
    speech.speak('Guten Morgen.', 'a')

    expect(synth.speak).toHaveBeenCalledTimes(1)
    expect(synth.cancel).toHaveBeenCalledTimes(2)
    expect(speech.speakingId.value).toBeNull()
  })

  it('switches to another item without the old one clearing the new state', () => {
    const synth = stubSpeech()
    const speech = useSpeech()

    speech.speak('Erster Satz.', 'a')
    const first = synth.speak.mock.calls.at(0)?.at(0) as FakeUtterance
    speech.speak('Zweiter Satz.', 'b')
    first.onerror?.()

    expect(speech.speakingId.value).toBe('b')
  })
})

import { getCurrentInstance, onBeforeUnmount, ref } from 'vue'
import type { Ref } from 'vue'

const GERMAN = 'de-DE'
/** Slightly slower than normal speech, so learners can follow every word. */
const LEARNER_RATE = 0.9
/** Voice names that usually mean a natural-sounding (neural or premium) voice. */
const HIGH_QUALITY = /google|natural|neural|premium|enhanced|siri/i

const normaliseLang = (lang: string): string => lang.replace('_', '-').toLowerCase()

/**
 * Picks the best German voice installed on the device: a de-DE voice before other
 * German variants (de-AT, de-CH), and a natural-sounding voice before a robotic one.
 */
export function pickGermanVoice(
  voices: readonly SpeechSynthesisVoice[]
): SpeechSynthesisVoice | undefined {
  const score = (voice: SpeechSynthesisVoice): number =>
    (normaliseLang(voice.lang) === 'de-de' ? 2 : 0) + (HIGH_QUALITY.test(voice.name) ? 1 : 0)
  return voices
    .filter((voice) => normaliseLang(voice.lang).startsWith('de'))
    .sort((a, b) => score(b) - score(a))
    .at(0)
}

export interface Speech {
  /** False when the browser has no speech synthesis; hide play buttons then. */
  isSupported: boolean
  /** Id of the text being spoken right now, or null when silent. */
  speakingId: Ref<string | null>
  /** Speaks German text. Calling it again with the same id stops it instead. */
  speak: (text: string, id: string) => void
  stop: () => void
}

/** Reads German text aloud with the browser's built-in speech synthesis. */
export function useSpeech(): Speech {
  const synth =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
      ? window.speechSynthesis
      : undefined
  const speakingId = ref<string | null>(null)

  function stop(): void {
    synth?.cancel()
    speakingId.value = null
  }

  function speak(text: string, id: string): void {
    if (synth === undefined) return
    if (speakingId.value === id) {
      stop()
      return
    }
    synth.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = GERMAN
    utterance.rate = LEARNER_RATE
    const voice = pickGermanVoice(synth.getVoices())
    if (voice !== undefined) utterance.voice = voice

    const finish = (): void => {
      if (speakingId.value === id) speakingId.value = null
    }
    utterance.onend = finish
    utterance.onerror = finish

    speakingId.value = id
    synth.speak(utterance)
  }

  if (getCurrentInstance() !== null) onBeforeUnmount(stop)

  return { isSupported: synth !== undefined, speakingId, speak, stop }
}

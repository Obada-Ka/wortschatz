import { defineStore } from 'pinia'
import { ref } from 'vue'

import type { UserEntry, UserWord } from '@/domain/userData'
import { getUserStore } from '@/lib/storage'

export type MyWordsStatus = 'idle' | 'loading' | 'ready' | 'error'

/** The learner's own words, kept in memory and saved through the storage module (ADR 0002). */
export const useMyWordsStore = defineStore('myWords', () => {
  const words = ref<UserWord[]>([])
  const status = ref<MyWordsStatus>('idle')
  const error = ref<string | null>(null)

  async function reload(): Promise<void> {
    status.value = 'loading'
    error.value = null
    try {
      words.value = await getUserStore().listWords()
      status.value = 'ready'
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Could not load your words.'
      status.value = 'error'
    }
  }

  async function load(): Promise<void> {
    if (status.value === 'loading' || status.value === 'ready') return
    await reload()
  }

  /** Adds a word, or changes the word with this id. */
  async function save(entry: UserEntry, id?: string): Promise<UserWord> {
    const saved = await getUserStore().saveWord({ id, entry })
    const exists = words.value.some((word) => word.id === saved.id)
    words.value = exists
      ? words.value.map((word) => (word.id === saved.id ? saved : word))
      : [...words.value, saved]
    return saved
  }

  async function remove(id: string): Promise<void> {
    await getUserStore().deleteWord(id)
    words.value = words.value.filter((word) => word.id !== id)
  }

  return { words, status, error, load, reload, save, remove }
})

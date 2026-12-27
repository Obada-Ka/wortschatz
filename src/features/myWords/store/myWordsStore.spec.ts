import { createPinia, setActivePinia } from 'pinia'

import type { UserEntry } from '@/domain/userData'
import { USER_DATA_KEY } from '@/lib/storage'

import { useMyWordsStore } from './myWordsStore'

const entry = (meaning: string): UserEntry => ({
  kind: 'word',
  data: { word: 'fröhlich', meaning, example: 'Sie ist fröhlich.' }
})

beforeEach(() => {
  localStorage.removeItem(USER_DATA_KEY)
  setActivePinia(createPinia())
})

describe('useMyWordsStore', () => {
  it('loads, adds, changes and removes the learner’s words', async () => {
    const store = useMyWordsStore()
    await store.load()
    expect(store.status).toBe('ready')
    expect(store.words).toEqual([])

    const added = await store.save(entry('happy'))
    expect(store.words).toEqual([added])

    const changed = await store.save(entry('cheerful'), added.id)
    expect(store.words).toEqual([changed])
    expect(changed.id).toBe(added.id)

    await store.remove(added.id)
    expect(store.words).toEqual([])
  })

  it('keeps the words in the browser between visits', async () => {
    const saved = await useMyWordsStore().save(entry('happy'))

    setActivePinia(createPinia())
    const fresh = useMyWordsStore()
    await fresh.load()

    expect(fresh.words).toEqual([saved])
  })
})

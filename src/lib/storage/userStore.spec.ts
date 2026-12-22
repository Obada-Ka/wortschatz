import { UserDataError } from '@/domain/userData'
import type { UserEntry, UserWord } from '@/domain/userData'

import { createLocalStorageDriver, createMemoryDriver } from './drivers'
import { createUserStore } from './userStore'
import type { UserStoreOptions } from './userStore'

const noun = (meaning: string): UserEntry => ({
  kind: 'noun',
  data: {
    article: 'der',
    word: 'Tisch',
    plural: 'Tische',
    pluralOnly: false,
    meaning,
    example: 'Ich kaufe einen Tisch.'
  }
})

const meaningOf = (word: UserWord | undefined): string | undefined =>
  word?.entry.kind === 'noun' ? word.entry.data.meaning : undefined

/** A clock that ticks one second per call and ids that count up, for exact assertions. */
function fixedOptions(extra: UserStoreOptions = {}): UserStoreOptions {
  let second = 0
  let next = 0
  return {
    now: () => new Date(Date.UTC(2026, 11, 23, 10, 0, second++)),
    newId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
    ...extra
  }
}

describe('createUserStore', () => {
  it('starts empty and saves a new word with an id and timestamps', async () => {
    const store = createUserStore(createMemoryDriver(), fixedOptions())
    expect(await store.listWords()).toEqual([])

    const saved = await store.saveWord({ entry: noun('table') })

    expect(saved).toMatchObject({
      id: '00000000-0000-4000-8000-000000000001',
      createdAt: '2026-12-23T10:00:00.000Z',
      updatedAt: '2026-12-23T10:00:00.000Z'
    })
    expect(await store.listWords()).toEqual([saved])
  })

  it('keeps the id and creation time when a word is changed', async () => {
    const store = createUserStore(createMemoryDriver(), fixedOptions())
    const first = await store.saveWord({ entry: noun('table') })

    const changed = await store.saveWord({ id: first.id, entry: noun('desk') })

    expect(changed.id).toBe(first.id)
    expect(changed.createdAt).toBe(first.createdAt)
    expect(changed.updatedAt).not.toBe(first.updatedAt)
    const words = await store.listWords()
    expect(words).toHaveLength(1)
    expect(meaningOf(words.at(0))).toBe('desk')
  })

  it('deletes a word', async () => {
    const store = createUserStore(createMemoryDriver(), fixedOptions())
    const saved = await store.saveWord({ entry: noun('table') })
    await store.deleteWord(saved.id)
    expect(await store.listWords()).toEqual([])
  })

  it('never loses a save when two happen at the same time', async () => {
    const store = createUserStore(createMemoryDriver(), fixedOptions())
    await Promise.all([
      store.saveWord({ entry: noun('one') }),
      store.saveWord({ entry: noun('two') })
    ])
    expect(await store.listWords()).toHaveLength(2)
  })

  it('exports a backup file with the current format version', async () => {
    const store = createUserStore(createMemoryDriver(), fixedOptions())
    const saved = await store.saveWord({ entry: noun('table') })

    const backup = await store.exportBackup()

    expect(backup).toEqual({
      app: 'wortschatz',
      version: 1,
      exportedAt: '2026-12-23T10:00:01.000Z',
      words: [saved]
    })
  })

  it('merges an imported backup, keeping the newest copy of each word', async () => {
    const store = createUserStore(createMemoryDriver(), fixedOptions())
    const mine = await store.saveWord({ entry: noun('old meaning') })
    const backup = {
      app: 'wortschatz',
      version: 1,
      exportedAt: '2026-12-24T10:00:00.000Z',
      words: [
        { ...mine, updatedAt: '2026-12-24T09:00:00.000Z', entry: noun('new meaning') },
        { ...mine, id: '00000000-0000-4000-8000-0000000000ff', entry: noun('extra') }
      ]
    }

    const report = await store.importBackup(backup)

    expect(report).toEqual({ added: 1, updated: 1, unchanged: 0 })
    const words = await store.listWords()
    expect(words.map(meaningOf)).toEqual(['new meaning', 'extra'])
  })

  it('replaces everything when importing in replace mode', async () => {
    const store = createUserStore(createMemoryDriver(), fixedOptions())
    await store.saveWord({ entry: noun('will be gone') })
    const other = createUserStore(createMemoryDriver(), fixedOptions())
    await other.saveWord({ id: '00000000-0000-4000-8000-0000000000ee', entry: noun('kept') })

    await store.importBackup(await other.exportBackup(), 'replace')

    expect((await store.listWords()).map(meaningOf)).toEqual(['kept'])
  })

  it('changes nothing when the imported file is not a valid backup', async () => {
    const store = createUserStore(createMemoryDriver(), fixedOptions())
    const saved = await store.saveWord({ entry: noun('table') })

    await expect(store.importBackup({ hello: 'world' })).rejects.toBeInstanceOf(UserDataError)
    await expect(store.importBackup({ app: 'wortschatz', version: 7 })).rejects.toMatchObject({
      code: 'newer-version'
    })
    expect(await store.listWords()).toEqual([saved])
  })

  it('calls onFirstWrite once, after the first save', async () => {
    const onFirstWrite = vi.fn()
    const store = createUserStore(createMemoryDriver(), fixedOptions({ onFirstWrite }))
    await store.listWords()
    expect(onFirstWrite).not.toHaveBeenCalled()

    await store.saveWord({ entry: noun('one') })
    await store.saveWord({ entry: noun('two') })
    expect(onFirstWrite).toHaveBeenCalledTimes(1)
  })
})

describe('createLocalStorageDriver', () => {
  const key = 'wortschatz:test-user-data'

  beforeEach(() => {
    localStorage.removeItem(key)
  })

  it('keeps the data in localStorage between store instances', async () => {
    const first = createUserStore(createLocalStorageDriver(localStorage, key), fixedOptions())
    const saved = await first.saveWord({ entry: noun('table') })

    const second = createUserStore(createLocalStorageDriver(localStorage, key), fixedOptions())

    expect(await second.listWords()).toEqual([saved])
  })

  it('reports damaged saved data instead of crashing', async () => {
    localStorage.setItem(key, '{not json')
    const store = createUserStore(createLocalStorageDriver(localStorage, key), fixedOptions())
    await expect(store.listWords()).rejects.toBeInstanceOf(UserDataError)
  })
})

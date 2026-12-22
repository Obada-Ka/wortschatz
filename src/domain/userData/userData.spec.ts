import { mergeRecords } from './mergeRecords'
import { UserDataError, migrateUserData, parseBackup } from './migrate'
import type { UserWord } from './schema'

const ID_A = '00000000-0000-4000-8000-00000000000a'
const ID_B = '00000000-0000-4000-8000-00000000000b'

const word = (id: string, updatedAt: string, meaning = 'table'): UserWord => ({
  id,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt,
  entry: {
    kind: 'noun',
    data: {
      article: 'der',
      word: 'Tisch',
      plural: 'Tische',
      pluralOnly: false,
      meaning,
      example: 'Ich kaufe einen Tisch.'
    }
  }
})

/** The error code a call throws, or undefined when it does not throw. */
function errorCode(call: () => unknown): string | undefined {
  try {
    call()
  } catch (error) {
    return error instanceof UserDataError ? error.code : 'unexpected'
  }
  return undefined
}

describe('migrateUserData', () => {
  it('accepts data in the current format', () => {
    const data = migrateUserData({ version: 1, words: [word(ID_A, '2026-12-01T10:00:00.000Z')] })
    expect(data.words).toHaveLength(1)
    expect(data.words.at(0)?.entry.kind).toBe('noun')
  })

  it('rejects anything that is not saved data', () => {
    expect(errorCode(() => migrateUserData(null))).toBe('not-user-data')
    expect(errorCode(() => migrateUserData('hello'))).toBe('not-user-data')
    expect(errorCode(() => migrateUserData([]))).toBe('not-user-data')
    expect(errorCode(() => migrateUserData({ words: [] }))).toBe('not-user-data')
  })

  it('rejects data from a newer version of the app', () => {
    expect(errorCode(() => migrateUserData({ version: 99, words: [] }))).toBe('newer-version')
  })

  it('rejects an unknown older format and damaged records', () => {
    expect(errorCode(() => migrateUserData({ version: 0, words: [] }))).toBe('invalid')
    expect(
      errorCode(() =>
        migrateUserData({ version: 1, words: [{ ...word(ID_A, 'now'), id: 'not-a-uuid' }] })
      )
    ).toBe('invalid')
  })
})

describe('parseBackup', () => {
  it('only accepts files that come from Wortschatz', () => {
    expect(errorCode(() => parseBackup({ version: 1, words: [] }))).toBe('not-user-data')
    expect(
      parseBackup({
        app: 'wortschatz',
        version: 1,
        exportedAt: '2026-12-23T10:00:00.000Z',
        words: []
      }).words
    ).toEqual([])
  })
})

describe('mergeRecords', () => {
  it('adds new records and keeps the newest copy of shared ones', () => {
    const existing = [word(ID_A, '2026-12-01T10:00:00.000Z', 'old meaning')]
    const incoming = [
      word(ID_A, '2026-12-02T10:00:00.000Z', 'new meaning'),
      word(ID_B, '2026-12-02T10:00:00.000Z')
    ]

    const { items, report } = mergeRecords(existing, incoming)

    expect(report).toEqual({ added: 1, updated: 1, unchanged: 0 })
    expect(items.map((item) => item.id)).toEqual([ID_A, ID_B])
    const merged = items.at(0)?.entry
    expect(merged?.kind === 'noun' ? merged.data.meaning : '').toBe('new meaning')
  })

  it('keeps the existing record when the incoming one is older or equally new', () => {
    const existing = [word(ID_A, '2026-12-05T10:00:00.000Z', 'mine')]
    const { items, report } = mergeRecords(existing, [
      word(ID_A, '2026-12-01T10:00:00.000Z', 'older'),
      word(ID_A, '2026-12-05T10:00:00.000Z', 'same time')
    ])
    expect(report).toEqual({ added: 0, updated: 0, unchanged: 2 })
    expect(items).toEqual(existing)
  })
})

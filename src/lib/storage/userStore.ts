import { USER_DATA_VERSION, mergeRecords, migrateUserData, parseBackup } from '@/domain/userData'
import type {
  BackupFile,
  RecordMergeReport,
  UserData,
  UserEntry,
  UserWord
} from '@/domain/userData'

/**
 * Where a store keeps its data. A driver only reads and writes the whole snapshot;
 * the store does everything else, so drivers stay tiny (memory, localStorage, …).
 */
export interface SnapshotDriver {
  /** The saved data as stored (any format version), or null when nothing is saved yet. */
  read: () => Promise<unknown>
  write: (data: UserData) => Promise<void>
}

export interface SaveWordInput {
  /** Leave out to add a new word; pass an existing id to change that word. */
  id?: string
  entry: UserEntry
}

/** merge: combine with what is saved (newest copy wins). replace: discard what is saved. */
export type ImportMode = 'merge' | 'replace'

/**
 * The one way the app saves and loads the learner's data (ADR 0002). Every call is
 * asynchronous, so a server-backed store can replace the browser one later.
 */
export interface UserStore {
  listWords: () => Promise<UserWord[]>
  saveWord: (input: SaveWordInput) => Promise<UserWord>
  deleteWord: (id: string) => Promise<void>
  exportBackup: () => Promise<BackupFile>
  /** Throws a UserDataError and changes nothing if the file is not a valid backup. */
  importBackup: (raw: unknown, mode?: ImportMode) => Promise<RecordMergeReport>
}

export interface UserStoreOptions {
  now?: () => Date
  newId?: () => string
  /** Called once, after the first successful write (e.g. to ask for persistent storage). */
  onFirstWrite?: () => void
}

const emptyData = (): UserData => ({ version: USER_DATA_VERSION, words: [] })

export function createUserStore(driver: SnapshotDriver, options: UserStoreOptions = {}): UserStore {
  const now = options.now ?? ((): Date => new Date())
  const newId = options.newId ?? ((): string => crypto.randomUUID())
  let hasWritten = false

  // Operations run one after another, so two quick saves never overwrite each other.
  let queue: Promise<unknown> = Promise.resolve()
  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = queue.then(task)
    queue = result.catch(() => undefined)
    return result
  }

  async function load(): Promise<UserData> {
    const raw = await driver.read()
    return raw === null ? emptyData() : migrateUserData(raw)
  }

  async function save(data: UserData): Promise<void> {
    await driver.write(data)
    if (!hasWritten) {
      hasWritten = true
      options.onFirstWrite?.()
    }
  }

  return {
    listWords: () => enqueue(async () => (await load()).words),

    saveWord: (input) =>
      enqueue(async () => {
        const data = await load()
        const timestamp = now().toISOString()
        const id = input.id ?? newId()
        const existing = data.words.find((word) => word.id === id)
        const word: UserWord = {
          id,
          createdAt: existing?.createdAt ?? timestamp,
          updatedAt: timestamp,
          entry: input.entry
        }
        const words =
          existing === undefined
            ? [...data.words, word]
            : data.words.map((current) => (current.id === id ? word : current))
        await save({ ...data, words })
        return word
      }),

    deleteWord: (id) =>
      enqueue(async () => {
        const data = await load()
        const words = data.words.filter((word) => word.id !== id)
        if (words.length !== data.words.length) await save({ ...data, words })
      }),

    exportBackup: () =>
      enqueue(async () => {
        const data = await load()
        const backup: BackupFile = {
          app: 'wortschatz',
          version: USER_DATA_VERSION,
          exportedAt: now().toISOString(),
          words: data.words
        }
        return backup
      }),

    importBackup: (raw, mode = 'merge') =>
      enqueue(async () => {
        // Parse first: an invalid file must not touch the saved data.
        const incoming = parseBackup(raw)
        if (mode === 'replace') {
          await save({ version: USER_DATA_VERSION, words: incoming.words })
          return { added: incoming.words.length, updated: 0, unchanged: 0 }
        }
        const data = await load()
        const { items, report } = mergeRecords(data.words, incoming.words)
        if (report.added + report.updated > 0) await save({ ...data, words: items })
        return report
      })
  }
}

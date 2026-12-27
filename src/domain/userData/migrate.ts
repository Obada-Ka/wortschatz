import { USER_DATA_VERSION, userDataSchema } from './schema.ts'
import type { UserData } from './schema.ts'

export type UserDataErrorCode = 'not-user-data' | 'newer-version' | 'invalid'

/** A problem with saved data or a backup file. `message` is written for the learner. */
export class UserDataError extends Error {
  readonly code: UserDataErrorCode

  constructor(code: UserDataErrorCode, message: string) {
    super(message)
    this.name = 'UserDataError'
    this.code = code
  }
}

type RawData = Record<string, unknown>

/**
 * Upgrades from format N to N + 1, keyed by N. Add one entry per format change and
 * never edit an old one: it must keep working for backups made long ago (ADR 0003).
 */
const MIGRATIONS: Partial<Record<number, (data: RawData) => RawData>> = {}

const isRawData = (value: unknown): value is RawData =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Turns saved data of any known format into the current format, or throws a
 * UserDataError. Nothing is changed when it throws.
 */
export function migrateUserData(raw: unknown): UserData {
  if (!isRawData(raw)) throw new UserDataError('not-user-data', 'This is not Wortschatz data.')
  const version = raw.version
  if (typeof version !== 'number' || !Number.isInteger(version)) {
    throw new UserDataError('not-user-data', 'This is not Wortschatz data.')
  }
  if (version > USER_DATA_VERSION) {
    throw new UserDataError(
      'newer-version',
      'This data was made by a newer version of Wortschatz. Reload the app and try again.'
    )
  }

  let data = raw
  for (let from = version; from < USER_DATA_VERSION; from += 1) {
    const upgrade = MIGRATIONS[from]
    if (upgrade === undefined) {
      throw new UserDataError('invalid', `This data uses an unknown format (${from}).`)
    }
    data = { ...upgrade(data), version: from + 1 }
  }

  const result = userDataSchema.safeParse(data)
  if (!result.success) throw new UserDataError('invalid', 'The data is damaged or incomplete.')
  return result.data
}

/** Reads a backup file's contents: it must come from Wortschatz, in any known format. */
export function parseBackup(raw: unknown): UserData {
  if (!isRawData(raw) || raw.app !== 'wortschatz') {
    throw new UserDataError('not-user-data', 'This file is not a Wortschatz backup.')
  }
  return migrateUserData(raw)
}

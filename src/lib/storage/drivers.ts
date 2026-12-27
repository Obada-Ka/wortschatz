import { UserDataError } from '@/domain/userData'
import type { UserData } from '@/domain/userData'

import type { SnapshotDriver } from './userStore.ts'

export const USER_DATA_KEY = 'wortschatz:user-data'

/**
 * Keeps the data in memory, stored as JSON text like a real browser would, so tests
 * see the same round trip. Used in tests and as a fallback when storage is unavailable.
 */
export function createMemoryDriver(initial: unknown = null): SnapshotDriver {
  let stored: string | null = initial === null ? null : JSON.stringify(initial)
  return {
    read: () => Promise.resolve(stored === null ? null : (JSON.parse(stored) as unknown)),
    write: (data: UserData) => {
      stored = JSON.stringify(data)
      return Promise.resolve()
    }
  }
}

/** Saves the data in the browser's localStorage under one key (ADR 0004). */
export function createLocalStorageDriver(
  storage: Storage = window.localStorage,
  key: string = USER_DATA_KEY
): SnapshotDriver {
  return {
    read: () => {
      const text = storage.getItem(key)
      if (text === null) return Promise.resolve(null)
      try {
        return Promise.resolve(JSON.parse(text) as unknown)
      } catch {
        return Promise.reject(new UserDataError('invalid', 'The saved data is damaged.'))
      }
    },
    write: (data: UserData) => {
      try {
        storage.setItem(key, JSON.stringify(data))
        return Promise.resolve()
      } catch {
        return Promise.reject(
          new Error('Could not save: the browser storage is full or not available.')
        )
      }
    }
  }
}

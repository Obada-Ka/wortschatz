import { createLocalStorageDriver } from './drivers.ts'
import { requestPersistentStorage } from './persistence.ts'
import { createUserStore } from './userStore.ts'
import type { UserStore } from './userStore.ts'

export * from './drivers.ts'
export * from './persistence.ts'
export * from './userStore.ts'

let store: UserStore | undefined

/**
 * The app's one store for the learner's data (ADR 0002): the browser for now, a
 * backend later. Created on first use, so nothing touches storage at import time.
 */
export function getUserStore(): UserStore {
  store ??= createUserStore(createLocalStorageDriver(), {
    onFirstWrite: () => void requestPersistentStorage()
  })
  return store
}

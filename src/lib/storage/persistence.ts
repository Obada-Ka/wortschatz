export type PersistenceState = 'granted' | 'denied' | 'unsupported'

/**
 * Asks the browser to keep the learner's data even when the device runs low on space
 * (ADR 0001). Browsers decide on their own; some never ask the user.
 */
export async function requestPersistentStorage(): Promise<PersistenceState> {
  const storage: Partial<StorageManager> | undefined =
    typeof navigator === 'undefined' ? undefined : navigator.storage
  if (storage === undefined || storage.persist === undefined || storage.persisted === undefined) {
    return 'unsupported'
  }
  try {
    if (await storage.persisted()) return 'granted'
    return (await storage.persist()) ? 'granted' : 'denied'
  } catch {
    return 'unsupported'
  }
}

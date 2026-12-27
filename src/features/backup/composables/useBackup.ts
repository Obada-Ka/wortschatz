import { ref } from 'vue'
import type { Ref } from 'vue'

import { UserDataError } from '@/domain/userData'
import { getUserStore } from '@/lib/storage'
import type { UserStore } from '@/lib/storage'

export interface Backup {
  busy: Ref<boolean>
  /** The result of the last export or import, written for the learner. */
  message: Ref<string | null>
  failed: Ref<boolean>
  exportBackup: () => Promise<void>
  importBackup: (file: File) => Promise<void>
}

const count = (value: number, noun: string): string => `${value} ${noun}${value === 1 ? '' : 's'}`

/** Saves a file in the browser's downloads. */
function download(text: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  // Give the browser a moment to start the download before freeing the file.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Export and import of the learner's data as a backup file (ADR 0001). */
export function useBackup(store: UserStore = getUserStore()): Backup {
  const busy = ref(false)
  const message = ref<string | null>(null)
  const failed = ref(false)

  async function run(task: () => Promise<string>): Promise<void> {
    busy.value = true
    failed.value = false
    try {
      message.value = await task()
    } catch (error) {
      failed.value = true
      message.value =
        error instanceof UserDataError ? error.message : 'Something went wrong. Please try again.'
    } finally {
      busy.value = false
    }
  }

  const exportBackup = (): Promise<void> =>
    run(async () => {
      const backup = await store.exportBackup()
      download(
        JSON.stringify(backup, null, 2),
        `wortschatz-backup-${backup.exportedAt.slice(0, 10)}.json`
      )
      return `Backup saved with ${count(backup.words.length, 'word')}.`
    })

  const importBackup = (file: File): Promise<void> =>
    run(async () => {
      let raw: unknown
      try {
        raw = JSON.parse(await file.text())
      } catch {
        throw new UserDataError('not-user-data', 'This file is not a Wortschatz backup.')
      }
      const report = await store.importBackup(raw, 'merge')
      return `Backup imported: ${report.added} new, ${report.updated} updated, ${report.unchanged} unchanged.`
    })

  return { busy, message, failed, exportBackup, importBackup }
}

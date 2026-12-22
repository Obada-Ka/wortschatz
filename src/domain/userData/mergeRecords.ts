import type { RecordMeta } from './schema.ts'

export interface RecordMergeReport {
  added: number
  updated: number
  unchanged: number
}

/**
 * Merges two lists of records by id (ADR 0003). When both sides have a record, the one
 * with the newer `updatedAt` wins; on a tie the existing record stays.
 */
export function mergeRecords<T extends RecordMeta>(
  existing: readonly T[],
  incoming: readonly T[]
): { items: T[]; report: RecordMergeReport } {
  const items = new Map(existing.map((record) => [record.id, record]))
  const report: RecordMergeReport = { added: 0, updated: 0, unchanged: 0 }

  for (const record of incoming) {
    const current = items.get(record.id)
    if (current === undefined) {
      items.set(record.id, record)
      report.added += 1
    } else if (Date.parse(record.updatedAt) > Date.parse(current.updatedAt)) {
      items.set(record.id, record)
      report.updated += 1
    } else {
      report.unchanged += 1
    }
  }

  return { items: [...items.values()], report }
}

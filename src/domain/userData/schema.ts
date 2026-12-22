import { z } from 'zod'

import { expressionSchema, nounSchema, verbSchema, wordSchema } from '@/domain/vocab'

/**
 * Current format of the learner's saved data and of backup files (ADR 0003).
 * Bump it when the format changes, and add a migration in migrate.ts.
 */
export const USER_DATA_VERSION = 1

const isoTime = z.iso.datetime()

/** Fields every record the learner creates or changes carries (ADR 0003). */
export const recordMetaSchema = z.object({
  /** Random UUID, created once and never changed. */
  id: z.uuid(),
  createdAt: isoTime,
  /** Set on every change; when data is merged, the newest copy wins. */
  updatedAt: isoTime
})

/** A vocabulary entry the learner added, tagged by kind so one list can hold every type. */
export const userEntrySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('noun'), data: nounSchema }),
  z.object({ kind: z.literal('verb'), data: verbSchema }),
  z.object({ kind: z.literal('word'), data: wordSchema }),
  z.object({ kind: z.literal('expression'), data: expressionSchema })
])

export const userWordSchema = recordMetaSchema.extend({ entry: userEntrySchema })

/** Everything the learner has saved, as stored in the browser (or later on a server). */
export const userDataSchema = z.object({
  version: z.literal(USER_DATA_VERSION),
  words: z.array(userWordSchema).default([])
})

/** A backup file: the saved data plus a marker that it came from Wortschatz. */
export const backupFileSchema = userDataSchema.extend({
  app: z.literal('wortschatz'),
  exportedAt: isoTime
})

export type RecordMeta = z.infer<typeof recordMetaSchema>
export type UserEntry = z.infer<typeof userEntrySchema>
export type UserWord = z.infer<typeof userWordSchema>
export type UserData = z.infer<typeof userDataSchema>
export type BackupFile = z.infer<typeof backupFileSchema>

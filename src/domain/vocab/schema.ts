import { z } from 'zod'

export const articleSchema = z.enum(['der', 'die', 'das'])
export const caseSchema = z.enum(['Akk', 'Dat', 'Gen'])
export const auxiliarySchema = z.enum(['haben', 'sein'])
export const verbTagSchema = z.enum(['separable', 'irregular', 'reflexive'])

const text = z.string().trim().min(1)

export const nounSchema = z.object({
  article: articleSchema,
  word: text,
  /** `null` when the noun has no plural (e.g. der Spaß) or is plural-only. */
  plural: text.nullable(),
  pluralOnly: z.boolean().default(false),
  /** The case the word appears in within its example sentence, when known. */
  case: caseSchema.optional(),
  meaning: text,
  example: text,
  /** English translation of the example sentence. */
  translation: text.optional()
})

/** What a verb governs: a bare case ("Akk") or preposition(s) + case ("in + Dat"). */
export const verbObjectSchema = z.object({
  case: caseSchema,
  prepositions: z.array(text).default([])
})

export const verbSchema = z.object({
  infinitive: text,
  meaning: text,
  present: z.object({ ich: text, er: text }),
  auxiliary: auxiliarySchema,
  participle: text,
  /** Präteritum, er/sie/es form. */
  preterite: text,
  takes: z.array(verbObjectSchema).default([]),
  tags: z.array(verbTagSchema).default([]),
  example: text,
  /** English translation of the example sentence. */
  translation: text.optional()
})

/** Adjectives, adverbs, conjunctions and short fixed phrases: anything that is not a noun or verb. */
export const wordSchema = z.object({
  word: text,
  meaning: text,
  example: text,
  translation: text.optional()
})

/** A reusable sentence pattern or phrase, with an example and its English translation. */
export const expressionSchema = z.object({
  expression: text,
  /** What the pattern means or how it is used. */
  meaning: text,
  example: text,
  translation: text
})

const sixForms = z.array(text).length(6)

export const modalSchema = z.object({
  infinitive: text,
  meaning: text,
  /** Present tense in the order of PERSONS. */
  present: sixForms,
  /** One example sentence per person, same order as `present`. */
  examples: sixForms,
  preterite: text,
  perfekt: text
})

/** The shape of both the site's dataset and any file you upload to extend it. */
/**
 * Where a connector sends the verb:
 * - position0: outside the clause, normal word order (und, aber, denn …)
 * - position1: takes position 1, the verb follows straight after it (deshalb, trotzdem …)
 * - verbEnd: starts a subordinate clause, the conjugated verb goes to the end (weil, dass …)
 * - twoPart: two-part connectors (sowohl … als auch, je … desto …)
 */
export const connectorGroupSchema = z.enum(['position0', 'position1', 'verbEnd', 'twoPart'])

/** Example text where *asterisks* mark the conjugated verb; they must come in pairs. */
const markedText = text.refine((value) => value.split('*').length % 2 === 1, {
  message: 'Unbalanced * marks'
})

export const connectorSchema = z.object({
  connector: text,
  meaning: text,
  group: connectorGroupSchema,
  example: markedText,
  translation: text,
  /** verbEnd only: the subordinate clause comes first, so the main clause starts with its verb. */
  frontExample: markedText.optional(),
  frontTranslation: text.optional()
})

export const vocabFileSchema = z.object({
  version: z.literal(1),
  nouns: z.array(nounSchema).default([]),
  verbs: z.array(verbSchema).default([]),
  modals: z.array(modalSchema).default([]),
  words: z.array(wordSchema).default([]),
  expressions: z.array(expressionSchema).default([]),
  connectors: z.array(connectorSchema).default([])
})

export const PERSONS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'] as const

export type Article = z.infer<typeof articleSchema>
export type GrammarCase = z.infer<typeof caseSchema>
export type Auxiliary = z.infer<typeof auxiliarySchema>
export type VerbTag = z.infer<typeof verbTagSchema>
export type Noun = z.infer<typeof nounSchema>
export type VerbObject = z.infer<typeof verbObjectSchema>
export type Verb = z.infer<typeof verbSchema>
export type Modal = z.infer<typeof modalSchema>
export type Word = z.infer<typeof wordSchema>
export type Expression = z.infer<typeof expressionSchema>
export type ConnectorGroup = z.infer<typeof connectorGroupSchema>
export type Connector = z.infer<typeof connectorSchema>
export type VocabData = z.infer<typeof vocabFileSchema>

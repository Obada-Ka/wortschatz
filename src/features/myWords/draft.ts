import { userEntrySchema } from '@/domain/userData'
import type { UserEntry } from '@/domain/userData'
import type { Article, Auxiliary, Verb } from '@/domain/vocab'

import type { EntryKind } from './dictionary'

/** What the add-word form edits: plain strings, turned into an entry on save. */
export interface Draft {
  headword: string
  article: Article | ''
  plural: string
  pluralOnly: boolean
  meaning: string
  example: string
  translation: string
  ich: string
  er: string
  preterite: string
  participle: string
  auxiliary: Auxiliary
  takes: Verb['takes']
  tags: Verb['tags']
}

/** Draft fields that are typed into a text box. */
export type TextField =
  | 'headword'
  | 'plural'
  | 'meaning'
  | 'example'
  | 'translation'
  | 'ich'
  | 'er'
  | 'preterite'
  | 'participle'

export function emptyDraft(): Draft {
  return {
    headword: '',
    article: '',
    plural: '',
    pluralOnly: false,
    meaning: '',
    example: '',
    translation: '',
    ich: '',
    er: '',
    preterite: '',
    participle: '',
    auxiliary: 'haben',
    takes: [],
    tags: []
  }
}

/** A draft filled from an existing entry (one of the learner's, or a built-in one). */
export function draftFromEntry(entry: UserEntry): Draft {
  const draft = emptyDraft()
  switch (entry.kind) {
    case 'noun':
      return {
        ...draft,
        headword: entry.data.word,
        article: entry.data.article,
        plural: entry.data.plural ?? '',
        pluralOnly: entry.data.pluralOnly,
        meaning: entry.data.meaning,
        example: entry.data.example,
        translation: entry.data.translation ?? ''
      }
    case 'verb':
      return {
        ...draft,
        headword: entry.data.infinitive,
        meaning: entry.data.meaning,
        example: entry.data.example,
        translation: entry.data.translation ?? '',
        ich: entry.data.present.ich,
        er: entry.data.present.er,
        preterite: entry.data.preterite,
        participle: entry.data.participle,
        auxiliary: entry.data.auxiliary,
        takes: entry.data.takes,
        tags: entry.data.tags
      }
    case 'word':
      return {
        ...draft,
        headword: entry.data.word,
        meaning: entry.data.meaning,
        example: entry.data.example,
        translation: entry.data.translation ?? ''
      }
    case 'expression':
      return {
        ...draft,
        headword: entry.data.expression,
        meaning: entry.data.meaning,
        example: entry.data.example,
        translation: entry.data.translation
      }
  }
}

const optional = (value: string): string | undefined => (value.trim() === '' ? undefined : value)

/** Labels used in validation messages, by draft field name. */
const FIELD_LABELS: Record<string, string> = {
  article: 'der, die or das',
  word: 'the word',
  infinitive: 'the infinitive',
  expression: 'the expression',
  plural: 'the plural',
  meaning: 'the meaning',
  example: 'an example sentence',
  translation: 'the English translation',
  present: 'the ich and er forms',
  preterite: 'the Präteritum',
  participle: 'the Partizip II'
}

export type BuildResult = { ok: true; entry: UserEntry } | { ok: false; errors: string[] }

/** Turns a draft into a valid entry, or lists what is missing in plain words. */
export function buildEntry(kind: EntryKind, draft: Draft): BuildResult {
  const common = { meaning: draft.meaning, example: draft.example }
  const candidate = {
    noun: {
      kind,
      data: {
        ...common,
        article: draft.article,
        word: draft.headword,
        plural: optional(draft.plural) ?? null,
        pluralOnly: draft.pluralOnly,
        translation: optional(draft.translation)
      }
    },
    verb: {
      kind,
      data: {
        ...common,
        infinitive: draft.headword,
        present: { ich: draft.ich, er: draft.er },
        auxiliary: draft.auxiliary,
        participle: draft.participle,
        preterite: draft.preterite,
        takes: draft.takes,
        tags: draft.tags,
        translation: optional(draft.translation)
      }
    },
    word: {
      kind,
      data: { ...common, word: draft.headword, translation: optional(draft.translation) }
    },
    expression: {
      kind,
      data: { ...common, expression: draft.headword, translation: draft.translation }
    }
  }[kind]

  const result = userEntrySchema.safeParse(candidate)
  if (result.success) return { ok: true, entry: result.data }

  const missing = new Set(
    result.error.issues.map((issue) => {
      const field = String(issue.path.at(1) ?? '')
      return FIELD_LABELS[field] ?? field
    })
  )
  return { ok: false, errors: [...missing].map((label) => `Please add ${label}.`) }
}

import type { UserEntry } from '@/domain/userData'
import type { Expression, Noun, Verb, Word } from '@/domain/vocab'
import { compareGerman, foldText } from '@/utils/text'

/** The app's built-in vocabulary, used to suggest and prefill what the learner adds. */
export interface Dictionary {
  nouns: readonly Noun[]
  verbs: readonly Verb[]
  words: readonly Word[]
  expressions: readonly Expression[]
}

export type EntryKind = UserEntry['kind']

/** The word that names an entry: the noun, the infinitive, the word or the expression. */
export function headwordOf(entry: UserEntry): string {
  switch (entry.kind) {
    case 'noun':
      return entry.data.word
    case 'verb':
      return entry.data.infinitive
    case 'word':
      return entry.data.word
    case 'expression':
      return entry.data.expression
  }
}

/** How an entry is named in lists and messages: nouns with their article. */
export function displayName(entry: UserEntry): string {
  return entry.kind === 'noun' ? `${entry.data.article} ${entry.data.word}` : headwordOf(entry)
}

/** Identity used to spot the same word added twice (nouns include their article). */
export function wordKey(kind: EntryKind, headword: string, article = ''): string {
  return `${kind}:${kind === 'noun' ? `${article}:` : ''}${foldText(headword)}`
}

export function entryKey(entry: UserEntry): string {
  return wordKey(entry.kind, headwordOf(entry), entry.kind === 'noun' ? entry.data.article : '')
}

function entriesOfKind(dictionary: Dictionary, kind: EntryKind): UserEntry[] {
  switch (kind) {
    case 'noun':
      return dictionary.nouns.map((data) => ({ kind, data }))
    case 'verb':
      return dictionary.verbs.map((data) => ({ kind, data }))
    case 'word':
      return dictionary.words.map((data) => ({ kind, data }))
    case 'expression':
      return dictionary.expressions.map((data) => ({ kind, data }))
  }
}

/**
 * Built-in entries whose headword starts with what the learner typed (umlauts and ß
 * folded), exact matches first. Empty for fewer than two characters.
 */
export function findSuggestions(
  dictionary: Dictionary,
  kind: EntryKind,
  typed: string,
  limit = 5
): UserEntry[] {
  const needle = foldText(typed)
  if (needle.length < 2) return []
  return entriesOfKind(dictionary, kind)
    .filter((entry) => foldText(headwordOf(entry)).startsWith(needle))
    .sort((a, b) => {
      const exact =
        Number(foldText(headwordOf(b)) === needle) - Number(foldText(headwordOf(a)) === needle)
      return exact !== 0 ? exact : compareGerman(headwordOf(a), headwordOf(b))
    })
    .slice(0, limit)
}

/** The built-in entry with exactly this headword, if there is one. */
export function findExact(
  dictionary: Dictionary,
  kind: EntryKind,
  typed: string
): UserEntry | undefined {
  const needle = foldText(typed)
  return entriesOfKind(dictionary, kind).find((entry) => foldText(headwordOf(entry)) === needle)
}

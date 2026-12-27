import type { Article } from '@/domain/vocab'

import type { EntryKind } from './dictionary'

/** Article colours: text for the word, a soft background for the right answer. */
export const ARTICLE_STYLES: Record<Article, { text: string; soft: string }> = {
  der: { text: 'text-der', soft: 'bg-der-soft border-der' },
  die: { text: 'text-die', soft: 'bg-die-soft border-die' },
  das: { text: 'text-das', soft: 'bg-das-soft border-das' }
}

export const ARTICLES: readonly Article[] = ['der', 'die', 'das']

export const KIND_OPTIONS: readonly { value: EntryKind; label: string }[] = [
  { value: 'noun', label: 'Noun' },
  { value: 'verb', label: 'Verb' },
  { value: 'word', label: 'Other word' },
  { value: 'expression', label: 'Expression' }
]

export const KIND_LABEL: Record<EntryKind, string> = {
  noun: 'noun',
  verb: 'verb',
  word: 'word',
  expression: 'expression'
}

export const HEADWORD_LABEL: Record<EntryKind, string> = {
  noun: 'German noun (without the article)',
  verb: 'Infinitive',
  word: 'Word or short phrase',
  expression: 'Expression'
}

export const HEADWORD_PLACEHOLDER: Record<EntryKind, string> = {
  noun: 'e.g. Rechnung',
  verb: 'e.g. einschlafen',
  word: 'e.g. fröhlich',
  expression: 'e.g. Will man …, muss man …'
}

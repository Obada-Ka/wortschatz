import type { Article } from './schema.ts'

export interface ArticleHint {
  article: Article
  /** The ending that decided it, without the dash, e.g. "ung". */
  ending: string
  /** true: the rule has practically no exceptions; false: it is only the usual case. */
  always: boolean
}

/**
 * Noun endings that predict the article, longest first so the most specific ending
 * wins. Only well-established rules; "always" is set only where exceptions are rare.
 */
const RULES: readonly ArticleHint[] = [
  { ending: 'schaft', article: 'die', always: true },
  { ending: 'ismus', article: 'der', always: true },
  { ending: 'chen', article: 'das', always: true },
  { ending: 'lein', article: 'das', always: true },
  { ending: 'heit', article: 'die', always: true },
  { ending: 'keit', article: 'die', always: true },
  { ending: 'tion', article: 'die', always: true },
  { ending: 'sion', article: 'die', always: true },
  { ending: 'ling', article: 'der', always: true },
  { ending: 'ment', article: 'das', always: false },
  { ending: 'ung', article: 'die', always: true },
  { ending: 'tät', article: 'die', always: true },
  { ending: 'enz', article: 'die', always: false },
  { ending: 'ist', article: 'der', always: false },
  { ending: 'ik', article: 'die', always: false },
  { ending: 'ur', article: 'die', always: false },
  { ending: 'ei', article: 'die', always: false },
  { ending: 'ie', article: 'die', always: false },
  { ending: 'um', article: 'das', always: false },
  { ending: 'or', article: 'der', always: false },
  { ending: 'e', article: 'die', always: false }
]

/** Suggests an article from a noun's ending, or undefined when no rule applies. */
export function suggestArticle(noun: string): ArticleHint | undefined {
  const word = noun.trim().toLocaleLowerCase('de')
  // Short words are too often exceptions (das Ei, der See) for an ending rule to help.
  return RULES.find((rule) => word.length > rule.ending.length + 1 && word.endsWith(rule.ending))
}

/** "Words ending in -ung are always die." */
export function describeArticleHint(hint: ArticleHint): string {
  return `Words ending in -${hint.ending} are ${hint.always ? 'always' : 'usually'} ${hint.article}.`
}

import type { UserWord } from '@/domain/userData'
import { foldText } from '@/utils/text'

import { headwordOf } from './dictionary'

/** The learner's words that match a search (word, meaning, example or translation), newest first. */
export function filterMyWords(words: readonly UserWord[], query: string): UserWord[] {
  const needle = foldText(query)
  return words
    .filter((word) => {
      if (needle === '') return true
      const { meaning, example, translation } = word.entry.data
      return [headwordOf(word.entry), meaning, example, translation ?? ''].some((field) =>
        foldText(field).includes(needle)
      )
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

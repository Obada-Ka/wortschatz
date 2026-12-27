import type { UserWord } from '@/domain/userData'
import type { Noun } from '@/domain/vocab'

import { displayName, entryKey, findExact, findSuggestions, wordKey } from './dictionary'
import type { Dictionary } from './dictionary'
import { buildEntry, draftFromEntry, emptyDraft } from './draft'
import { filterMyWords } from './filter'

const rechnung: Noun = {
  article: 'die',
  word: 'Rechnung',
  plural: 'Rechnungen',
  pluralOnly: false,
  meaning: 'bill, invoice',
  example: 'Ich bezahle die Rechnung.'
}

const dictionary: Dictionary = {
  nouns: [
    rechnung,
    {
      article: 'das',
      word: 'Recht',
      plural: 'Rechte',
      pluralOnly: false,
      meaning: 'right, law',
      example: 'Du hast recht.'
    },
    {
      article: 'die',
      word: 'Straße',
      plural: 'Straßen',
      pluralOnly: false,
      meaning: 'street',
      example: 'Die Straße ist lang.'
    }
  ],
  verbs: [],
  words: [],
  expressions: []
}

describe('dictionary helpers', () => {
  it('suggests entries that start with the typed text, exact match first', () => {
    expect(findSuggestions(dictionary, 'noun', 'rech').map(displayName)).toEqual([
      'die Rechnung',
      'das Recht'
    ])
    expect(findSuggestions(dictionary, 'noun', 'recht').map(displayName)).toEqual(['das Recht'])
  })

  it('folds umlauts and ß, and waits for two characters', () => {
    expect(findSuggestions(dictionary, 'noun', 'strasse').map(displayName)).toEqual(['die Straße'])
    expect(findSuggestions(dictionary, 'noun', 'r')).toEqual([])
    expect(findSuggestions(dictionary, 'verb', 'rech')).toEqual([])
  })

  it('finds an exact entry and builds stable keys', () => {
    const rechnung = findExact(dictionary, 'noun', ' rechnung ')
    expect(rechnung && displayName(rechnung)).toBe('die Rechnung')
    expect(rechnung && entryKey(rechnung)).toBe(wordKey('noun', 'Rechnung', 'die'))
    expect(wordKey('noun', 'See', 'der')).not.toBe(wordKey('noun', 'See', 'die'))
  })
})

describe('buildEntry', () => {
  it('turns a complete noun draft into an entry', () => {
    const result = buildEntry('noun', {
      ...emptyDraft(),
      headword: 'Rechnung',
      article: 'die',
      plural: 'Rechnungen',
      meaning: 'bill',
      example: 'Ich bezahle die Rechnung.'
    })
    expect(result).toEqual({
      ok: true,
      entry: {
        kind: 'noun',
        data: {
          article: 'die',
          word: 'Rechnung',
          plural: 'Rechnungen',
          pluralOnly: false,
          meaning: 'bill',
          example: 'Ich bezahle die Rechnung.'
        }
      }
    })
  })

  it('stores an empty plural as no plural', () => {
    const result = buildEntry('noun', {
      ...emptyDraft(),
      headword: 'Obst',
      article: 'das',
      meaning: 'fruit',
      example: 'Ich esse Obst.'
    })
    expect(result.ok && result.entry.kind === 'noun' && result.entry.data.plural).toBeNull()
  })

  it('lists what is missing in plain words', () => {
    const result = buildEntry('verb', { ...emptyDraft(), headword: 'einschlafen' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors).toContain('Please add the meaning.')
      expect(result.errors).toContain('Please add the Partizip II.')
      expect(result.errors).toContain('Please add the ich and er forms.')
    }
    const noArticle = buildEntry('noun', { ...emptyDraft(), headword: 'Tisch' })
    expect(!noArticle.ok && noArticle.errors).toContain('Please add der, die or das.')
  })

  it('requires a translation for expressions only', () => {
    const base = {
      ...emptyDraft(),
      headword: 'zum Glück',
      meaning: 'luckily',
      example: 'Zum Glück!'
    }
    expect(buildEntry('word', base).ok).toBe(true)
    expect(buildEntry('expression', base).ok).toBe(false)
    expect(buildEntry('expression', { ...base, translation: 'Luckily!' }).ok).toBe(true)
  })

  it('round-trips through draftFromEntry', () => {
    const first = buildEntry('noun', {
      ...draftFromEntry({ kind: 'noun', data: rechnung }),
      translation: 'I pay the bill.'
    })
    expect(first.ok).toBe(true)
    if (first.ok) expect(buildEntry('noun', draftFromEntry(first.entry))).toEqual(first)
  })
})

describe('filterMyWords', () => {
  const word = (id: string, createdAt: string, meaning: string): UserWord => ({
    id,
    createdAt,
    updatedAt: createdAt,
    entry: { kind: 'word', data: { word: `Wort ${id}`, meaning, example: 'Beispiel.' } }
  })
  const words = [
    word('1', '2026-12-01T10:00:00.000Z', 'cheerful'),
    word('2', '2026-12-03T10:00:00.000Z', 'already'),
    word('3', '2026-12-02T10:00:00.000Z', 'cheap')
  ]

  it('shows the newest words first', () => {
    expect(filterMyWords(words, '').map((item) => item.id)).toEqual(['2', '3', '1'])
  })

  it('searches the word, meaning, example and translation', () => {
    expect(filterMyWords(words, 'chee').map((item) => item.id)).toEqual(['1'])
    expect(filterMyWords(words, 'wort 3').map((item) => item.id)).toEqual(['3'])
  })
})

import { describeArticleHint, suggestArticle } from './articleRules'

describe('suggestArticle', () => {
  it('knows the endings that always decide the article', () => {
    expect(suggestArticle('Rechnung')).toEqual({ article: 'die', ending: 'ung', always: true })
    expect(suggestArticle('Freundschaft')?.article).toBe('die')
    expect(suggestArticle('Mädchen')?.article).toBe('das')
    expect(suggestArticle('Lehrling')?.article).toBe('der')
    expect(suggestArticle('Information')?.article).toBe('die')
  })

  it('marks rules with exceptions as only usual', () => {
    expect(suggestArticle('Blume')).toEqual({ article: 'die', ending: 'e', always: false })
    expect(suggestArticle('Museum')).toEqual({ article: 'das', ending: 'um', always: false })
  })

  it('prefers the longest matching ending', () => {
    // -schaft, not a shorter ending that also matches
    expect(suggestArticle('Mannschaft')?.ending).toBe('schaft')
  })

  it('gives no hint when no rule applies or the word is too short', () => {
    expect(suggestArticle('Tisch')).toBeUndefined()
    expect(suggestArticle('Ei')).toBeUndefined()
    expect(suggestArticle('  ')).toBeUndefined()
  })
})

describe('describeArticleHint', () => {
  it('says how reliable the rule is', () => {
    expect(describeArticleHint({ article: 'die', ending: 'ung', always: true })).toBe(
      'Words ending in -ung are always die.'
    )
    expect(describeArticleHint({ article: 'die', ending: 'e', always: false })).toBe(
      'Words ending in -e are usually die.'
    )
  })
})

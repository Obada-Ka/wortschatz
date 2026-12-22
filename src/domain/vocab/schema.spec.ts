import { loadVocab } from '@/lib/loadVocab'

import { connectorKey, expressionKey, modalKey, nounKey, verbKey, wordKey } from './keys'
import {
  connectorSchema,
  expressionSchema,
  nounSchema,
  verbSchema,
  vocabFileSchema
} from './schema'

describe('seed data', () => {
  it('is valid and has every section', async () => {
    const data = await loadVocab()
    expect(data.nouns).toHaveLength(347)
    expect(data.verbs).toHaveLength(212)
    expect(data.modals).toHaveLength(7)
    expect(data.words).toHaveLength(65)
    expect(data.expressions).toHaveLength(98)
    expect(data.connectors).toHaveLength(52)
  })

  it('contains no duplicate entries', async () => {
    const { nouns, verbs, modals, words, expressions, connectors } = await loadVocab()
    expect(new Set(nouns.map(nounKey)).size).toBe(nouns.length)
    expect(new Set(verbs.map(verbKey)).size).toBe(verbs.length)
    expect(new Set(modals.map(modalKey)).size).toBe(modals.length)
    expect(new Set(words.map(wordKey)).size).toBe(words.length)
    expect(new Set(expressions.map(expressionKey)).size).toBe(expressions.length)
    expect(new Set(connectors.map(connectorKey)).size).toBe(connectors.length)
  })

  it('converts legacy plural markers', async () => {
    const { nouns } = await loadVocab()
    expect(nouns.find((noun) => noun.word === 'Spaß')).toMatchObject({
      plural: null,
      pluralOnly: false
    })
    expect(nouns.find((noun) => noun.word === 'Leute')).toMatchObject({
      plural: null,
      pluralOnly: true
    })
  })

  it('splits present tense and governed cases into structured data', async () => {
    const { verbs } = await loadVocab()
    expect(verbs.find((verb) => verb.infinitive === 'anfangen')?.present).toEqual({
      ich: 'fange an',
      er: 'fängt an'
    })
    expect(verbs.find((verb) => verb.infinitive === 'fliegen')?.takes).toEqual([
      { case: 'Dat', prepositions: ['nach'] }
    ])
    expect(verbs.find((verb) => verb.infinitive === 'kommen')?.takes).toEqual([
      { case: 'Dat', prepositions: ['aus', 'nach'] }
    ])
  })
})

describe('connector schema', () => {
  const weil = {
    connector: 'weil',
    meaning: 'because',
    group: 'verbEnd',
    example: 'Ich bleibe zu Hause, weil ich krank *bin*.',
    translation: 'I am staying at home because I am ill.',
    frontExample: 'Weil ich krank *bin*, *bleibe* ich zu Hause.',
    frontTranslation: 'Because I am ill, I am staying at home.'
  }

  it('accepts a connector with both word orders', () => {
    expect(connectorSchema.safeParse(weil).success).toBe(true)
  })

  it('rejects an unknown group and unbalanced verb marks', () => {
    expect(connectorSchema.safeParse({ ...weil, group: 'gruppe4' }).success).toBe(false)
    expect(connectorSchema.safeParse({ ...weil, example: 'Weil ich *bin, …' }).success).toBe(false)
  })
})

describe('schemas', () => {
  const noun = {
    article: 'der',
    word: 'Tisch',
    plural: 'Tische',
    case: 'Akk',
    meaning: 'table',
    example: 'Ich kaufe einen Tisch.'
  }

  it('applies defaults to optional fields', () => {
    expect(nounSchema.parse(noun).pluralOnly).toBe(false)
  })

  it('accepts a noun without a case and with a translation', () => {
    const parsed = nounSchema.parse({ ...noun, case: undefined, translation: 'I buy a table.' })
    expect(parsed.case).toBeUndefined()
    expect(parsed.translation).toBe('I buy a table.')
  })

  it('requires a translation for an expression', () => {
    const expression = {
      expression: 'Will man …, muss man …',
      meaning: 'If you want to …, you have to …',
      example: 'Will man Deutsch lernen, muss man jeden Tag üben.'
    }
    expect(expressionSchema.safeParse(expression).success).toBe(false)
    expect(
      expressionSchema.safeParse({
        ...expression,
        translation: 'If you want to learn German, you have to practise every day.'
      }).success
    ).toBe(true)
  })

  it('rejects an unknown article', () => {
    expect(nounSchema.safeParse({ ...noun, article: 'den' }).success).toBe(false)
  })

  it('rejects blank text', () => {
    expect(nounSchema.safeParse({ ...noun, meaning: '   ' }).success).toBe(false)
  })

  it('rejects a verb with an unknown auxiliary', () => {
    const verb = {
      infinitive: 'gehen',
      meaning: 'to go',
      present: { ich: 'gehe', er: 'geht' },
      auxiliary: 'werden',
      participle: 'gegangen',
      preterite: 'ging',
      example: 'Wir gehen.'
    }
    expect(verbSchema.safeParse(verb).success).toBe(false)
  })

  it('requires the file version and defaults missing sections to empty', () => {
    expect(vocabFileSchema.safeParse({ nouns: [] }).success).toBe(false)
    expect(vocabFileSchema.parse({ version: 1 })).toEqual({
      version: 1,
      nouns: [],
      verbs: [],
      modals: [],
      words: [],
      expressions: [],
      connectors: []
    })
  })
})

import { compareGerman, foldText, splitMarked, stripMarks } from './text'

describe('foldText', () => {
  it('ignores case and umlauts so "uber" finds "Über"', () => {
    expect(foldText('Über')).toBe('uber')
  })

  it('treats ß as ss', () => {
    expect(foldText('Straße')).toBe('strasse')
  })

  it('trims whitespace', () => {
    expect(foldText('  Haus ')).toBe('haus')
  })
})

describe('splitMarked', () => {
  it('splits text into plain and *marked* parts', () => {
    expect(splitMarked('Weil ich krank *bin*, *bleibe* ich zu Hause.')).toEqual([
      { text: 'Weil ich krank ', marked: false },
      { text: 'bin', marked: true },
      { text: ', ', marked: false },
      { text: 'bleibe', marked: true },
      { text: ' ich zu Hause.', marked: false }
    ])
  })

  it('returns plain text unchanged', () => {
    expect(splitMarked('Ich habe weder Zeit noch Geld.')).toEqual([
      { text: 'Ich habe weder Zeit noch Geld.', marked: false }
    ])
  })
})

describe('stripMarks', () => {
  it('removes the marks', () => {
    expect(stripMarks('Weil ich krank *bin*.')).toBe('Weil ich krank bin.')
  })
})

describe('compareGerman', () => {
  it('sorts umlauts next to their base letter', () => {
    expect(['Zug', 'Äpfel', 'Arzt'].sort(compareGerman)).toEqual(['Äpfel', 'Arzt', 'Zug'])
  })
})

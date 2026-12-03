/**
 * Lower-cases and strips diacritics so a search for "uber" finds "über" and
 * "strasse" finds "Straße".
 */
export function foldText(value: string): string {
  return value
    .toLocaleLowerCase('de')
    .replaceAll('ß', 'ss')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
}

export interface TextPart {
  text: string
  /** True for text wrapped in *asterisks*, e.g. the verb whose position matters. */
  marked: boolean
}

/** Splits "Weil ich krank *bin*, *bleibe* ich …" into plain and marked parts. */
export function splitMarked(value: string): TextPart[] {
  return value
    .split('*')
    .map((text, index) => ({ text, marked: index % 2 === 1 }))
    .filter((part) => part.text !== '')
}

/** Removes the *marks*, for searching and reading aloud. */
export function stripMarks(value: string): string {
  return value.replaceAll('*', '')
}

export function compareGerman(a: string, b: string): number {
  return a.localeCompare(b, 'de')
}

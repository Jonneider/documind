const STOPWORDS = new Set(
  `a al algo algunas algunos ante antes aquel aquella aquellas aquellos aqui asi aun
  bajo cada casi como con contra cual cuales cuando de del desde donde dos el ella ellas
  ello ellos en entre era eran es esa esas ese eso esos esta estaba estaban este esto estos
  estoy fue fueron ha habia han hasta hay la las le les lo los mas me mi mis mucho muchos muy
  nada ni no nos nosotros o os otra otras otro otros para pero poco por porque que quien
  se sea sean segun ser si sido siendo sin sobre son su sus tambien tan tanto te tiene
  tienen todo todos tras tu tus un una unas uno unos usted ustedes y ya yo
  the of and to in is are for on with as by at be this that from it or an was were
  which will can has have not but they their there what when how all any each`
    .split(/\s+/)
    .filter(Boolean),
)

export function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export function normalizeWhitespace(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00ad\u200b-\u200d\ufeff]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function tokenize(value: string): string[] {
  return stripAccents(value.toLowerCase())
    .replace(/[^a-z0-9áéíóúñü\s-]/gi, ' ')
    .split(/[\s-]+/)
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token) && !/^\d+$/.test(token))
}

export function isStopword(word: string): boolean {
  return STOPWORDS.has(stripAccents(word.toLowerCase()))
}

const ABBREVIATIONS = new Set([
  'sr', 'sra', 'srta', 'dr', 'dra', 'lic', 'ing', 'prof', 'ud', 'uds', 'etc', 'ej', 'p.ej',
  'art', 'num', 'núm', 'pag', 'pág', 'av', 'cl', 'tel', 'ref', 'vs', 'ee.uu', 's.a', 'c.a',
])

/** Divide en oraciones sin romper decimales, abreviaturas ni siglas. */
export function splitSentences(text: string): string[] {
  const clean = normalizeWhitespace(text).replace(/\n+/g, ' ')
  if (!clean) return []

  const sentences: string[] = []
  let buffer = ''
  for (let index = 0; index < clean.length; index += 1) {
    const char = clean[index]!
    buffer += char
    if (!/[.!?…]/.test(char)) continue

    const next = clean[index + 1]
    const previous = clean[index - 1] ?? ''
    const nextVisible = next === ' ' ? clean[index + 2] : next

    // Decimales (1.250,50) y horas (12.30): el punto va entre dígitos.
    if (char === '.' && /\d/.test(previous) && /\d/.test(next ?? '')) continue
    // Marcadores de lista: «1. Emisión…», «12. Cierre…».
    const beforeDot = buffer.slice(0, -1).trim().split(/\s+/).pop() ?? ''
    if (char === '.' && /^\d{1,2}$/.test(beforeDot)) continue
    // Abreviaturas y continuaciones en minúscula: «p. m.», «EE. uu.».
    if (next === ' ' && /[a-záéíóúñü]/.test(nextVisible ?? '')) continue
    if (next && next !== ' ') continue

    const lastWord = buffer
      .slice(0, -1)
      .split(/\s+/)
      .pop()
      ?.toLowerCase()
      .replace(/[^a-záéíóúñ.]/gi, '')
    if (lastWord && ABBREVIATIONS.has(lastWord.replace(/\.$/, ''))) continue

    const sentence = buffer.trim()
    if (sentence.length >= 12) sentences.push(sentence)
    buffer = ''
  }

  const tail = buffer.trim()
  if (tail.length >= 12) sentences.push(tail)
  return sentences
}

/** Palabras clave por frecuencia, con bonus para las que aparecen al inicio. */
export function extractKeywords(text: string, limit = 8): string[] {
  const tokens = tokenize(text)
  if (tokens.length === 0) return []

  const counts = new Map<string, { count: number; first: number }>()
  tokens.forEach((token, index) => {
    const entry = counts.get(token) ?? { count: 0, first: index }
    entry.count += 1
    counts.set(token, entry)
  })

  return [...counts.entries()]
    .map(([word, entry]) => ({
      word,
      score: entry.count * (1 + 1 / (1 + entry.first / 40)),
    }))
    .sort((a, b) => b.score - a.score || a.word.localeCompare(b.word))
    .slice(0, limit)
    .map((entry) => entry.word)
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value
  return `${value.slice(0, Math.max(0, max - 1)).trimEnd()}…`
}

export function countWords(text: string): number {
  const matches = text.match(/[\p{L}\p{N}]+/gu)
  return matches ? matches.length : 0
}

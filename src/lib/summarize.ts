import { splitSentences, tokenize } from './text'

export interface SummaryResult {
  summary: string
  sentences: string[]
}

/**
 * Resumen extractivo tipo TextRank simplificado: puntúa oraciones por
 * términos relevantes, longitud y posición, y las devuelve en orden original.
 */
export function summarize(text: string, maxSentences = 4): SummaryResult {
  const sentences = splitSentences(text)
  if (sentences.length <= maxSentences) {
    return { summary: sentences.join(' '), sentences }
  }

  const frequency = new Map<string, number>()
  for (const token of tokenize(text)) {
    frequency.set(token, (frequency.get(token) ?? 0) + 1)
  }

  const scored = sentences.map((sentence, index) => {
    const tokens = tokenize(sentence)
    if (tokens.length === 0) return { sentence, index, score: 0 }

    const unique = new Set(tokens)
    let weight = 0
    for (const token of unique) weight += frequency.get(token) ?? 0

    const density = weight / Math.sqrt(tokens.length)
    const positionBoost = index === 0 ? 1.35 : index < 3 ? 1.12 : 1
    const lengthPenalty = sentence.length > 320 ? 0.75 : 1
    return { sentence, index, score: density * positionBoost * lengthPenalty }
  })

  const selected = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.index - b.index)

  return {
    summary: selected.map((entry) => entry.sentence).join(' '),
    sentences: selected.map((entry) => entry.sentence),
  }
}

export function summaryLength(text: string): number {
  const words = tokenize(text).length
  if (words < 160) return 2
  if (words < 600) return 3
  if (words < 1500) return 4
  return 5
}

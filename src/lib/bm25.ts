import { tokenize } from './text'

export interface Bm25Index {
  tokens: string[][]
  docFreq: Map<string, number>
  avgLength: number
  total: number
}

/**
 * BM25 Okapi sobre fragmentos ya tokenizados.
 * k1 controla la saturación de frecuencia; b, la normalización por longitud.
 */
export function buildBm25(chunks: string[]): Bm25Index {
  const tokens = chunks.map((chunk) => tokenize(chunk))
  const docFreq = new Map<string, number>()

  for (const list of tokens) {
    for (const term of new Set(list)) {
      docFreq.set(term, (docFreq.get(term) ?? 0) + 1)
    }
  }

  const total = tokens.length
  const avgLength = total === 0 ? 0 : tokens.reduce((sum, list) => sum + list.length, 0) / total

  return { tokens, docFreq, avgLength, total }
}

export function bm25Scores(index: Bm25Index, query: string, k1 = 1.5, b = 0.75): number[] {
  const terms = [...new Set(tokenize(query))]
  const scores = new Array<number>(index.total).fill(0)
  if (terms.length === 0 || index.total === 0) return scores

  const idf = new Map<string, number>()
  for (const term of terms) {
    const df = index.docFreq.get(term) ?? 0
    idf.set(term, Math.log(1 + (index.total - df + 0.5) / (df + 0.5)))
  }

  index.tokens.forEach((tokens, position) => {
    if (tokens.length === 0) return
    const counts = new Map<string, number>()
    for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1)

    let score = 0
    for (const term of terms) {
      const freq = counts.get(term) ?? 0
      if (freq === 0) continue
      const denominator = freq + k1 * (1 - b + (b * tokens.length) / (index.avgLength || 1))
      score += (idf.get(term) ?? 0) * ((freq * (k1 + 1)) / denominator)
    }
    scores[position] = score
  })

  return scores
}

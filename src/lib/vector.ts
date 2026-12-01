import { normalizeVector } from './embed'

export interface RankedChunk {
  index: number
  score: number
}

/** Puntúa cada fragmento con su similitud semántica precalculada. */
export function scoreVectors(query: number[], vectors: number[][]): number[] {
  return vectors.map((vector) => {
    const a = normalizeVector(query)
    let dot = 0
    for (let index = 0; index < Math.min(a.length, vector.length); index += 1) {
      dot += (a[index] ?? 0) * (vector[index] ?? 0)
    }
    return dot
  })
}

export function topK(scores: number[], k: number, minScore = 0): RankedChunk[] {
  return scores
    .map((score, index) => ({ index, score }))
    .filter((entry) => entry.score > minScore)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Math.max(0, k))
}

export function minMax(scores: number[]): number[] {
  if (scores.length === 0) return []
  const min = Math.min(...scores)
  const max = Math.max(...scores)
  if (max - min < 1e-9) return scores.map(() => (max > 0 ? 1 : 0))
  return scores.map((score) => (score - min) / (max - min))
}

/**
 * Fusión lineal de señales normalizadas.
 * `alpha` alto prioriza similitud semántica; bajo, coincidencia de términos.
 */
export function fuseScores(semantic: number[], lexical: number[], alpha = 0.65): number[] {
  const length = Math.max(semantic.length, lexical.length)
  const sem = minMax(Array.from({ length }, (_, index) => semantic[index] ?? 0))
  const lex = minMax(Array.from({ length }, (_, index) => lexical[index] ?? 0))
  const weight = Math.min(1, Math.max(0, alpha))
  return Array.from({ length }, (_, index) => weight * (sem[index] ?? 0) + (1 - weight) * (lex[index] ?? 0))
}

/** Reciprocal Rank Fusion: robusta cuando las escalas no son comparables. */
export function reciprocalRankFusion(rankings: number[][], k = 60): number[] {
  const length = rankings.reduce((max, ranking) => Math.max(max, ranking.length), 0)
  const fused = new Array<number>(length).fill(0)
  for (const ranking of rankings) {
    const order = ranking
      .map((score, index) => ({ score, index }))
      .sort((a, b) => b.score - a.score)
    order.forEach((entry, rank) => {
      if (entry.score <= 0) return
      fused[entry.index] = (fused[entry.index] ?? 0) + 1 / (k + rank + 1)
    })
  }
  return fused
}

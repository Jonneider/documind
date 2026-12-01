import { bm25Scores, buildBm25 } from './bm25'
import { fuseScores } from './hybrid'
import { scoreVectors } from './vector'
import type { SearchHit, StoredChunk } from './types'

export interface SearchOptions {
  topK?: number
  alpha?: number
  docIds?: string[]
  minScore?: number
}

export interface ChunkWithTitle extends StoredChunk {
  docTitle: string
}

/**
 * Búsqueda híbrida: similitud vectorial + BM25, fusionadas y filtradas.
 * Los fragmentos vienen ya vectorizados para evitar recalcular embeddings.
 */
export function searchChunks(
  question: string,
  queryVector: number[],
  chunks: ChunkWithTitle[],
  options: SearchOptions = {},
): SearchHit[] {
  if (chunks.length === 0) return []

  const allowed = options.docIds && options.docIds.length > 0 ? new Set(options.docIds) : null
  const visible = allowed ? chunks.filter((chunk) => allowed.has(chunk.docId)) : chunks
  if (visible.length === 0) return []

  const semantic = scoreVectors(
    queryVector,
    visible.map((chunk) => chunk.vector),
  )
  const bm25 = buildBm25(visible.map((chunk) => chunk.text))
  const lexical = bm25Scores(bm25, question)
  const fused = fuseScores(semantic, lexical, options.alpha ?? 0.65)

  const topK = Math.max(1, options.topK ?? 6)
  const minScore = options.minScore ?? 0.001

  return visible
    .map((chunk, index) => ({
      chunkId: chunk.id,
      docId: chunk.docId,
      docTitle: chunk.docTitle,
      chunkIndex: chunk.index,
      text: chunk.text,
      score: fused[index] ?? 0,
      semantic: semantic[index] ?? 0,
      lexical: lexical[index] ?? 0,
    }))
    .filter((hit) => hit.score >= minScore)
    .sort((a, b) => b.score - a.score || a.chunkIndex - b.chunkIndex)
    .slice(0, topK)
}

import { tokenize } from './text'

export const DEFAULT_DIMS = 256

/** Hash FNV-1a de 32 bits, estable entre ejecuciones. */
function fnv1a(value: string): number {
  let hash = 0x811c9dc5
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

export function normalizeVector(vector: number[]): number[] {
  let norm = 0
  for (const value of vector) norm += value * value
  norm = Math.sqrt(norm)
  if (norm === 0) return vector
  return vector.map((value) => value / norm)
}

export function cosine(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length)
  let dot = 0
  let normA = 0
  let normB = 0
  for (let index = 0; index < length; index += 1) {
    const x = a[index] ?? 0
    const y = b[index] ?? 0
    dot += x * y
    normA += x * x
    normB += y * y
  }
  if (normA === 0 || normB === 0) return 0
  return dot / Math.sqrt(normA * normB)
}

/**
 * Embedding léxico por *feature hashing* sobre unigramas y bigramas.
 * No sustituye a un modelo semántico, pero funciona sin red, es
 * determinista y sirve como respaldo cuando el modelo no está disponible.
 */
export function embedLexical(text: string, dims = DEFAULT_DIMS): number[] {
  const tokens = tokenize(text)
  const vector = new Array<number>(dims).fill(0)
  if (tokens.length === 0) return vector

  const features: Array<{ value: string; weight: number }> = tokens.map((token) => ({
    value: token,
    weight: 1,
  }))
  for (let index = 0; index < tokens.length - 1; index += 1) {
    features.push({ value: `${tokens[index]} ${tokens[index + 1]}`, weight: 0.6 })
  }

  for (const feature of features) {
    const hash = fnv1a(feature.value)
    const slot = hash % dims
    const sign = (hash & 0x100) === 0 ? 1 : -1
    vector[slot] = (vector[slot] ?? 0) + sign * feature.weight
  }

  return normalizeVector(vector)
}

export interface VectorEntry {
  id: string
  vector: number[]
}

export interface VectorHit {
  id: string
  score: number
}

export function searchVectors(query: number[], entries: VectorEntry[], topK = 8): VectorHit[] {
  return entries
    .map((entry) => ({ id: entry.id, score: cosine(query, entry.vector) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, topK))
}

/* Compatibilidad con el nombre corto usado en la UI. */
export const embedText = embedLexical

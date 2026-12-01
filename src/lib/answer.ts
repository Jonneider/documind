import { splitSentences, tokenize, truncate } from './text'
import type { Citation, SearchHit } from './types'

export interface ExtractiveAnswer {
  text: string
  citations: Citation[]
  coverage: number
}

const MAX_CITATION_CHARS = 320
const MAX_SENTENCE_CHARS = 460
const MAX_ANSWER_CHARS = 720

interface Candidate {
  text: string
  overlap: number
  score: number
  hit: SearchHit
  hitIndex: number
  position: number
}

/** Encabezados como «2. Plazo de pago.»: aportan tema, no contenido. */
function isHeadingLike(sentence: string): boolean {
  const words = sentence.trim().split(/\s+/)
  return words.length <= 6 && sentence.length < 70
}

/** Coincidencia tolerante a plurales y variantes verbales cercanas. */
function related(a: string, b: string): boolean {
  if (a === b) return true
  if (a.length < 4 || b.length < 4) return false
  return a.slice(0, 4) === b.slice(0, 4) || a.slice(0, 3) === b.slice(0, 3)
}

function overlapWith(queryTerms: string[], text: string): number {
  const terms = [...new Set(tokenize(text))]
  return queryTerms.filter((query) => terms.some((term) => related(query, term))).length
}

function collectCandidates(question: string, hits: SearchHit[]): Candidate[] {
  const queryTerms = [...new Set(tokenize(question))]
  const candidates: Candidate[] = []

  hits.forEach((hit, hitIndex) => {
    const sentences = splitSentences(hit.text)
    const list = sentences.length > 0 ? sentences : [hit.text.trim()]

    for (let index = 0; index < list.length; index += 1) {
      const sentence = list[index]!
      const next = list[index + 1]
      const heading = isHeadingLike(sentence)
      const nextIsHeading = next ? isHeadingLike(next) : false

      let text = sentence
      if (heading) {
        if (!next || nextIsHeading) continue
        const window = `${sentence} ${next}`
        text = window.length > 380 ? next : window
      }

      if (text.length < 40 || text.length > MAX_SENTENCE_CHARS) continue
      const overlap = overlapWith(queryTerms, text)
      if (overlap === 0) continue

      const terms = new Set(tokenize(text))
      candidates.push({
        text,
        overlap,
        score: overlap / Math.sqrt(Math.max(1, terms.size)) + hit.score * 0.2,
        hit,
        hitIndex,
        position: index,
      })
    }
  })

  return candidates
}

/**
 * Respuesta extractiva basada en recuperación: conserva las oraciones que
 * cubren más términos de la pregunta, las ordena por su posición original y
 * las cita. Un encabezado se une a la oración siguiente para no responder con
 * un título suelto. No inventa contenido: si no hay coincidencias, lo dice.
 */
export function buildExtractiveAnswer(
  question: string,
  hits: SearchHit[],
  maxSentences = 4,
): ExtractiveAnswer {
  const queryTerms = [...new Set(tokenize(question))]
  const candidates = collectCandidates(question, hits)

  if (candidates.length === 0) {
    return {
      text: 'No encontré pasajes que respondan a esa pregunta en los documentos seleccionados. Prueba con otras palabras o sube el documento que contiene la información.',
      citations: [],
      coverage: 0,
    }
  }

  const maxOverlap = Math.max(...candidates.map((candidate) => candidate.overlap))
  const minOverlap = maxOverlap

  const ranked = candidates
    .filter((candidate) => candidate.overlap >= minOverlap)
    .sort((a, b) => b.score - a.score)

  const selected: Candidate[] = []
  const perHit = new Map<number, number>()

  for (const candidate of ranked) {
    if (selected.length >= maxSentences) break
    if ((perHit.get(candidate.hitIndex) ?? 0) >= 2) continue

    const key = candidate.text.toLowerCase()
    if (selected.some((entry) => entry.text.toLowerCase() === key)) continue
    if (
      selected.some(
        (entry) =>
          entry.text.toLowerCase().includes(key) || key.includes(entry.text.toLowerCase()),
      )
    ) {
      continue
    }

    selected.push(candidate)
    perHit.set(candidate.hitIndex, (perHit.get(candidate.hitIndex) ?? 0) + 1)
  }

  const ordered = [...selected].sort(
    (a, b) => a.hitIndex - b.hitIndex || a.position - b.position,
  )

  const picked: Candidate[] = []
  let length = 0
  for (const entry of ordered) {
    if (length > 0 && length + entry.text.length > MAX_ANSWER_CHARS) break
    picked.push(entry)
    length += entry.text.length + 1
  }

  const citations: Citation[] = []
  const seenChunks = new Set<string>()
  for (const entry of picked) {
    if (seenChunks.has(entry.hit.chunkId)) continue
    seenChunks.add(entry.hit.chunkId)
    citations.push({
      docId: entry.hit.docId,
      docTitle: entry.hit.docTitle,
      chunkIndex: entry.hit.chunkIndex,
      text: truncate(entry.hit.text, MAX_CITATION_CHARS),
      score: entry.hit.score,
    })
  }

  const text = picked
    .map((entry) => entry.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()

  const matched = queryTerms.filter((term) =>
    tokenize(text).some((token) => related(term, token)),
  )
  const coverage = queryTerms.length === 0 ? 0 : matched.length / queryTerms.length

  return { text, citations, coverage: Math.round(coverage * 100) / 100 }
}

import { normalizeWhitespace } from './text'

export interface ChunkOptions {
  maxChars?: number
  overlapChars?: number
}

export interface RawChunk {
  text: string
  start: number
  end: number
}

/**
 * Fragmenta respetando párrafos y oraciones. Garantiza avance: si un
 * fragmento no puede crecer, se corta en el límite duro.
 */
export function chunkText(input: string, options: ChunkOptions = {}): RawChunk[] {
  const maxChars = Math.max(200, options.maxChars ?? 900)
  const overlap = Math.max(0, Math.min(options.overlapChars ?? 140, Math.floor(maxChars / 3)))
  const text = normalizeWhitespace(input)
  if (!text) return []

  const chunks: RawChunk[] = []
  let cursor = 0

  while (cursor < text.length) {
    let end = Math.min(text.length, cursor + maxChars)
    if (end < text.length) {
      const window = text.slice(cursor, end)
      const boundary = lastBoundary(window)
      if (boundary > maxChars * 0.45) end = cursor + boundary
    }

    const slice = text.slice(cursor, end).trim()
    if (slice.length > 0) {
      const leading = text.slice(cursor, end).indexOf(slice)
      chunks.push({ text: slice, start: cursor + Math.max(0, leading), end })
    }

    if (end >= text.length) break
    let next = Math.max(cursor + 1, end - overlap)
    const space = text.indexOf(' ', next)
    if (space !== -1 && space - next <= 40) next = space + 1
    cursor = next <= cursor ? cursor + 1 : next
  }

  return chunks
}

/** Última frontera "natural" dentro de una ventana: párrafo > oración > espacio. */
function lastBoundary(window: string): number {
  const paragraph = window.lastIndexOf('\n\n')
  if (paragraph > window.length * 0.3) return paragraph

  const sentence = Math.max(
    window.lastIndexOf('. '),
    window.lastIndexOf('! '),
    window.lastIndexOf('? '),
    window.lastIndexOf('.\n'),
  )
  if (sentence > window.length * 0.3) return sentence + 1

  const space = window.lastIndexOf(' ')
  if (space > window.length * 0.3) return space

  return window.length
}

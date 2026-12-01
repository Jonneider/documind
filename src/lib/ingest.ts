import { chunkText } from './chunk'
import { embedLexical } from './embed'
import { extractEntities } from './extract'
import { embedWithModel } from './model'
import { countWords, extractKeywords } from './text'
import { summarize, summaryLength } from './summarize'
import type { DocumentRecord, EmbeddingMode, StoredChunk } from './types'

export interface IngestSource {
  title: string
  fileName: string
  mime: string
  size: number
  pages: number
  text: string
}

export type IngestStage = 'chunk' | 'embed' | 'save'

export interface IngestStatus {
  stage: IngestStage
  ratio: number
  message: string
}

export interface IngestResult {
  document: DocumentRecord
  chunks: StoredChunk[]
  warning?: string
}

const MAX_TEXT_CHARS = 600_000

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export async function buildDocument(
  source: IngestSource,
  options: {
    useModel?: boolean
    onStatus?: (status: IngestStatus) => void
    documentId?: string
  } = {},
): Promise<IngestResult> {
  const text = source.text.slice(0, MAX_TEXT_CHARS).trim()
  if (countWords(text) < 12) {
    throw new Error(
      'No se pudo extraer texto suficiente. Si el PDF es un escaneo, necesita reconocimiento óptico (OCR) antes de subirlo.',
    )
  }

  const docId = options.documentId ?? newId()
  options.onStatus?.({ stage: 'chunk', ratio: 0.15, message: 'Fragmentando el texto' })

  const rawChunks = chunkText(text, { maxChars: 1100, overlapChars: 160 })
  if (rawChunks.length === 0) throw new Error('El documento no contiene fragmentos utilizables.')

  let mode: EmbeddingMode = 'lexical'
  let warning: string | undefined
  let vectors: number[][]

  if (options.useModel) {
    try {
      options.onStatus?.({ stage: 'embed', ratio: 0.25, message: 'Cargando modelo semántico' })
      vectors = await embedWithModel(
        rawChunks.map((chunk) => chunk.text),
        (ratio) =>
          options.onStatus?.({
            stage: 'embed',
            ratio: 0.25 + ratio * 0.65,
            message: `Vectorizando fragmentos (${Math.round(ratio * 100)} %)`,
          }),
      )
      mode = 'model'
    } catch {
      warning =
        'El modelo semántico no está disponible; el documento se indexó con embeddings léxicos.'
      vectors = rawChunks.map((chunk) => embedLexical(chunk.text))
    }
  } else {
    options.onStatus?.({ stage: 'embed', ratio: 0.6, message: 'Calculando embeddings léxicos' })
    vectors = rawChunks.map((chunk) => embedLexical(chunk.text))
  }

  const chunks: StoredChunk[] = rawChunks.map((chunk, index) => ({
    id: `${docId}-${index}`,
    docId,
    index,
    text: chunk.text,
    start: chunk.start,
    end: chunk.end,
    tokens: countWords(chunk.text),
    vector: vectors[index] ?? [],
  }))

  const summary = summarize(text, summaryLength(text))
  const document: DocumentRecord = {
    id: docId,
    title: source.title,
    fileName: source.fileName,
    mime: source.mime,
    size: source.size,
    pages: source.pages,
    text,
    summary: summary.summary,
    keywords: extractKeywords(text, 10),
    entities: extractEntities(text),
    createdAt: new Date().toISOString(),
    chunkCount: chunks.length,
    wordCount: countWords(text),
    embedding: mode,
  }

  options.onStatus?.({ stage: 'save', ratio: 0.95, message: 'Guardando en el navegador' })
  return { document, chunks, warning }
}

export interface Entities {
  emails: string[]
  urls: string[]
  dates: string[]
  amounts: string[]
  phones: string[]
  ids: string[]
}

export interface DocChunk {
  id: string
  docId: string
  index: number
  text: string
  start: number
  end: number
  tokens: number
}

export type EmbeddingMode = 'model' | 'lexical'

export interface DocumentRecord {
  id: string
  title: string
  fileName: string
  mime: string
  size: number
  pages: number
  text: string
  summary: string
  keywords: string[]
  entities: Entities
  createdAt: string
  chunkCount: number
  wordCount: number
  embedding: EmbeddingMode
}

export interface StoredChunk extends DocChunk {
  vector: number[]
}

export interface SearchFilters {
  docIds?: string[]
}

export interface SearchHit {
  chunkId: string
  docId: string
  docTitle: string
  chunkIndex: number
  text: string
  score: number
  semantic: number
  lexical: number
}

export interface Citation {
  docId: string
  docTitle: string
  chunkIndex: number
  text: string
  score: number
}

export type AnswerMode = 'extractive' | 'llm'

export interface Answer {
  question: string
  text: string
  citations: Citation[]
  mode: AnswerMode
  coverage: number
  tookMs: number
}

export interface Settings {
  topK: number
  alpha: number
  useModel: boolean
  llm: {
    enabled: boolean
    baseUrl: string
    apiKey: string
    model: string
  }
}

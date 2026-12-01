import { embedLexical } from './embed'
import { embedWithModel } from './model'
import type { EmbeddingMode } from './types'

export interface QueryEmbedding {
  vector: number[]
  mode: EmbeddingMode
  warning?: string
}

/** Vectoriza la pregunta en el mismo espacio que los documentos indexados. */
export async function embedQuery(text: string, mode: EmbeddingMode): Promise<QueryEmbedding> {
  if (mode === 'model') {
    try {
      const [vector] = await embedWithModel([text])
      if (vector && vector.length > 0) return { vector, mode: 'model' }
    } catch {
      return {
        vector: embedLexical(text),
        mode: 'lexical',
        warning:
          'El modelo semántico no respondió; la búsqueda usó embeddings léxicos sobre los documentos compatibles.',
      }
    }
  }
  return { vector: embedLexical(text), mode: 'lexical' }
}

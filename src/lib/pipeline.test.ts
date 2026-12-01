import { describe, expect, it } from 'vitest'
import { buildExtractiveAnswer } from './answer'
import { embedLexical } from './embed'
import { buildDocument } from './ingest'
import { SAMPLE_DOCS } from './sample'
import { searchChunks } from './search'
import type { StoredChunk } from './types'

async function indexSamples() {
  const results = await Promise.all(
    SAMPLE_DOCS.map((sample) =>
      buildDocument({
        title: sample.title,
        fileName: sample.fileName,
        mime: 'text/plain',
        size: sample.text.length,
        pages: 1,
        text: sample.text,
      }),
    ),
  )
  const chunks = results.flatMap((result) =>
    result.chunks.map((chunk) => ({ ...chunk, docTitle: result.document.title })),
  )
  return { results, chunks }
}

function ask(question: string, chunks: Array<StoredChunk & { docTitle: string }>) {
  const hits = searchChunks(question, embedLexical(question), chunks, {
    topK: 6,
    alpha: 0.65,
  })
  return { hits, answer: buildExtractiveAnswer(question, hits) }
}

describe('pipeline completo sobre los documentos de ejemplo', () => {
  it('indexa los cuatro documentos en fragmentos con vector', async () => {
    const { results, chunks } = await indexSamples()
    expect(results).toHaveLength(4)
    expect(chunks.length).toBeGreaterThanOrEqual(4)
    for (const chunk of chunks) {
      expect(chunk.vector.length).toBeGreaterThan(0)
      expect(chunk.text.length).toBeLessThanOrEqual(1100)
    }
  })

  it('responde el plazo de pago citando la política de facturación', async () => {
    const { chunks } = await indexSamples()
    const { answer, hits } = ask('¿Cuál es el plazo de pago de las facturas?', chunks)

    expect(answer.text).toMatch(/15 días calendario/i)
    expect(answer.citations[0]?.docTitle).toBe('Política de facturación y cobranza')
    expect(hits[0]?.docTitle).toBe('Política de facturación y cobranza')
    expect(answer.coverage).toBeGreaterThan(0.5)
  })

  it('encuentra el recargo por mora y el lanzamiento del módulo', async () => {
    const { chunks } = await indexSamples()

    const mora = ask('¿Qué recargo se aplica por mora?', chunks)
    expect(mora.answer.text).toMatch(/2 % mensual/i)

    const lanzamiento = ask('¿Cuándo se lanza el módulo de reportes?', chunks)
    expect(lanzamiento.answer.text).toMatch(/15\/01\/2027/)
    expect(lanzamiento.answer.citations[0]?.docTitle).toBe(
      'Acta de reunión del comité de producto',
    )
  })

  it('distingue el manual del almacén del resto de documentos', async () => {
    const { chunks } = await indexSamples()
    const { answer, hits } = ask('¿Cuál es la tolerancia máxima de mermas?', chunks)

    expect(answer.text).toMatch(/1,5 %/)
    expect(hits[0]?.docTitle).toBe('Manual de operaciones del almacén')
  })

  it('no inventa una respuesta cuando no hay coincidencias', async () => {
    const { answer } = ask('¿Cuál es la capital de Marte?', [])
    expect(answer.text).toMatch(/no encontré/i)
    expect(answer.citations).toEqual([])
  })
})

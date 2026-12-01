import { describe, expect, it } from 'vitest'
import { buildExtractiveAnswer } from './answer'
import { extractEntities } from './extract'
import { searchChunks, type ChunkWithTitle } from './search'
import { summarize } from './summarize'
import { embedLexical } from './embed'
import type { SearchHit } from './types'

const TEXT = `
La factura debe emitirse con el RIF del cliente y la fecha de emisión.
El pago se realiza dentro de los 15 días siguientes a la emisión.
Si el cliente no paga a tiempo, se aplica un recargo del 2 % mensual.
El comprobante se envía a compras@estudioaurora.com antes del 15/12/2026.
El monto total asciende a USD 1.250,50 y puede pagarse por transferencia.
`.trim()

describe('resumen extractivo', () => {
  it('conserva el orden original de las oraciones elegidas', () => {
    const result = summarize(TEXT, 2)
    expect(result.sentences).toHaveLength(2)
    const first = TEXT.indexOf(result.sentences[0]!)
    const second = TEXT.indexOf(result.sentences[1]!)
    expect(first).toBeLessThan(second)
  })

  it('devuelve todo el texto si es corto', () => {
    const short = 'Una sola oración breve sobre el proyecto.'
    expect(summarize(short, 3).summary).toBe(short)
  })
})

describe('entidades', () => {
  it('encuentra correos, fechas, montos y teléfonos', () => {
    const entities = extractEntities(`${TEXT}\nContacto: +58 412 378 1508`)
    expect(entities.emails).toContain('compras@estudioaurora.com')
    expect(entities.dates).toContain('15/12/2026')
    expect(entities.amounts.some((amount) => amount.includes('1.250,50'))).toBe(true)
    expect(entities.phones.length).toBeGreaterThan(0)
  })

  it('no repite valores', () => {
    const entities = extractEntities('Escribe a a@b.com y de nuevo a a@b.com')
    expect(entities.emails).toEqual(['a@b.com'])
  })
})

describe('búsqueda híbrida', () => {
  const chunks: ChunkWithTitle[] = [
    {
      id: 'c1',
      docId: 'd1',
      docTitle: 'Política de facturación',
      index: 0,
      text: 'La factura debe emitirse con el RIF del cliente.',
      start: 0,
      end: 50,
      tokens: 10,
      vector: embedLexical('La factura debe emitirse con el RIF del cliente.'),
    },
    {
      id: 'c2',
      docId: 'd1',
      docTitle: 'Política de facturación',
      index: 1,
      text: 'El pago se realiza dentro de los 15 días siguientes.',
      start: 50,
      end: 100,
      tokens: 10,
      vector: embedLexical('El pago se realiza dentro de los 15 días siguientes.'),
    },
    {
      id: 'c3',
      docId: 'd2',
      docTitle: 'Recetario',
      index: 0,
      text: 'Mezcla la harina con agua y sal.',
      start: 0,
      end: 40,
      tokens: 8,
      vector: embedLexical('Mezcla la harina con agua y sal.'),
    },
  ]

  it('recupera primero el fragmento relevante', () => {
    const question = '¿Qué necesita la factura del cliente?'
    const hits = searchChunks(question, embedLexical(question), chunks, { topK: 3 })
    expect(hits[0]!.docId).toBe('d1')
  })

  it('respeta el filtro por documento', () => {
    const question = 'harina agua sal'
    const hits = searchChunks(question, embedLexical(question), chunks, { docIds: ['d2'] })
    expect(hits).toHaveLength(1)
    expect(hits[0]!.docId).toBe('d2')
  })

  it('devuelve una respuesta con citas del pasaje correcto', () => {
    const question = '¿Cuándo se realiza el pago?'
    const hits = searchChunks(question, embedLexical(question), chunks, { topK: 3 })
    const answer = buildExtractiveAnswer(question, hits)
    expect(answer.text.toLowerCase()).toContain('pago')
    expect(answer.citations.length).toBeGreaterThan(0)
    expect(answer.coverage).toBeGreaterThan(0)
  })

  it('avisa cuando no hay coincidencias', () => {
    const empty: SearchHit[] = []
    const answer = buildExtractiveAnswer('¿Cuál es la capital de Marte?', empty)
    expect(answer.text).toMatch(/no encontré/i)
    expect(answer.citations).toEqual([])
  })
})

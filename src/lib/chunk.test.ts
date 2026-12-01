import { describe, expect, it } from 'vitest'
import { chunkText } from './chunk'

describe('fragmentación', () => {
  it('respeta el tamaño máximo y cubre todo el texto', () => {
    const text = Array.from({ length: 40 }, (_, index) => `Oración número ${index} sobre facturación y clientes.`).join(' ')
    const chunks = chunkText(text, { maxChars: 400, overlapChars: 60 })

    expect(chunks.length).toBeGreaterThan(2)
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(400)
      expect(text.slice(chunk.start, chunk.end)).toContain(chunk.text)
    }
    expect(chunks[0]!.start).toBe(0)
    expect(chunks.at(-1)!.end).toBe(text.length)
  })

  it('mantiene solapamiento entre fragmentos consecutivos', () => {
    const text = 'Primera parte del documento. '.repeat(20)
    const chunks = chunkText(text, { maxChars: 300, overlapChars: 80 })
    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks[1]!.start).toBeLessThan(chunks[0]!.end)
  })

  it('no entra en bucle con una palabra gigante', () => {
    const chunks = chunkText('x'.repeat(5000), { maxChars: 500 })
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks.length).toBeLessThan(40)
    expect(chunks[0]!.start).toBe(0)
    expect(chunks.at(-1)!.end).toBe(5000)
    for (const chunk of chunks) expect(chunk.text.length).toBeLessThanOrEqual(500)
  })

  it('devuelve vacío con texto vacío', () => {
    expect(chunkText('   \n ')).toEqual([])
  })
})

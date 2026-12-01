import { describe, expect, it } from 'vitest'
import { bm25Scores, buildBm25 } from './bm25'
import { cosine, embedLexical, normalizeVector } from './embed'
import { fuseScores, minMax, reciprocalRankFusion } from './hybrid'

describe('BM25', () => {
  const chunks = [
    'La factura debe incluir el RIF del cliente y el monto total.',
    'El inventario se actualiza al registrar una venta.',
    'El clima de Caracas es cálido durante todo el año.',
  ]

  it('prioriza el fragmento con los términos consultados', () => {
    const scores = bm25Scores(buildBm25(chunks), 'RIF factura cliente')
    expect(scores[0]).toBeGreaterThan(scores[1]!)
    expect(scores[0]).toBeGreaterThan(scores[2]!)
  })

  it('devuelve ceros sin coincidencias', () => {
    const scores = bm25Scores(buildBm25(chunks), 'ornitorrinco')
    expect(scores.every((score) => score === 0)).toBe(true)
  })
})

describe('embeddings léxicos', () => {
  it('es determinista y normalizado', () => {
    const first = embedLexical('gestión documental offline')
    const second = embedLexical('gestión documental offline')
    expect(first).toEqual(second)
    expect(Math.sqrt(first.reduce((sum, value) => sum + value * value, 0))).toBeCloseTo(1, 6)
  })

  it('acerca textos relacionados más que textos ajenos', () => {
    const query = embedLexical('factura cliente impuesto')
    const related = embedLexical('la factura del cliente incluye impuesto')
    const unrelated = embedLexical('receta de arepas con queso')
    expect(cosine(query, related)).toBeGreaterThan(cosine(query, unrelated))
  })

  it('normaliza vectores vacíos sin dividir entre cero', () => {
    expect(normalizeVector([0, 0, 0])).toEqual([0, 0, 0])
    expect(cosine([0, 0], [1, 1])).toBe(0)
  })
})

describe('fusión híbrida', () => {
  it('escala las señales entre 0 y 1', () => {
    expect(minMax([2, 4, 6])).toEqual([0, 0.5, 1])
    expect(minMax([0, 0, 0])).toEqual([0, 0, 0])
  })

  it('combina semántica y léxica con el peso indicado', () => {
    const fused = fuseScores([1, 0], [0, 1], 0.75)
    expect(fused[0]).toBeCloseTo(0.75, 6)
    expect(fused[1]).toBeCloseTo(0.25, 6)
  })

  it('RRF premia aparecer alto en varias listas', () => {
    const fused = reciprocalRankFusion([
      [0.9, 0.1, 0],
      [0, 0.8, 0.2],
    ])
    expect(fused[0]).toBeGreaterThan(0)
    expect(fused[1]).toBeGreaterThan(fused[0]!)
  })
})

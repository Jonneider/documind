import { describe, expect, it } from 'vitest'
import { splitSentences, tokenize, extractKeywords, normalizeWhitespace } from './text'

describe('texto', () => {
  it('divide oraciones sin romper decimales ni abreviaturas', () => {
    const sentences = splitSentences(
      'El total es 1.250,50 USD. El Dr. Pérez firmó el contrato ayer. ¿Todo listo? Sí, todo está listo para la firma.',
    )
    expect(sentences).toHaveLength(4)
    expect(sentences[0]).toContain('1.250,50')
    expect(sentences[1]).toContain('Dr. Pérez')
  })

  it('normaliza espacios y saltos de línea', () => {
    expect(normalizeWhitespace('  Hola   mundo \r\n\n\n otra  ')).toBe('Hola mundo\n\notra')
  })

  it('tokeniza sin acentos y sin palabras vacías', () => {
    expect(tokenize('La Gestión de Documentos y la gestión Ágil')).toEqual(['gestion', 'documentos', 'gestion', 'agil'])
  })

  it('extrae palabras clave por frecuencia', () => {
    const keywords = extractKeywords(
      'factura factura cliente pago factura cliente impuesto total factura',
      3,
    )
    expect(keywords[0]).toBe('factura')
    expect(keywords).toContain('cliente')
    expect(keywords).toHaveLength(3)
  })
})

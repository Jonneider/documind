import type { Entities } from './types'

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g
const URL = /https?:\/\/[^\s<>"')]+/g
const DATE_NUMERIC = /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g
const DATE_ISO = /\b\d{4}-\d{2}-\d{2}\b/g
const DATE_LONG =
  /\b\d{1,2}\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+\d{4})?\b/gi
const AMOUNT_PREFIX = /(?:\$|USD|EUR|Bs\.?)\s?\d[\d.,]*/gi
const AMOUNT_SUFFIX = /\b\d[\d.,]*\s?(?:USD|EUR|Bs\.?|bol[ií]vares)\b/gi
const PHONE = /\+?\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3}[\s-]?\d{4}/g
const ID = /\b(?:[JVEPG]-?\d{6,9}-?\d?|[A-Z]{2,5}-\d{3,})\b/g

function unique(values: string[], limit = 12): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const value of values) {
    const clean = value.trim().replace(/\s+/g, ' ')
    const key = clean.toLowerCase()
    if (!clean || seen.has(key)) continue
    seen.add(key)
    result.push(clean)
    if (result.length >= limit) break
  }
  return result
}

function matches(text: string, pattern: RegExp): string[] {
  return text.match(pattern) ?? []
}

/** Entidades estructuradas (no NER): correos, enlaces, fechas, montos, teléfonos e identificadores. */
export function extractEntities(text: string): Entities {
  return {
    emails: unique(matches(text, EMAIL)),
    urls: unique(matches(text, URL)),
    dates: unique([
      ...matches(text, DATE_ISO),
      ...matches(text, DATE_NUMERIC),
      ...matches(text, DATE_LONG),
    ]),
    amounts: unique([...matches(text, AMOUNT_PREFIX), ...matches(text, AMOUNT_SUFFIX)]),
    phones: unique(matches(text, PHONE)),
    ids: unique(matches(text, ID)),
  }
}

export function countEntities(entities: Entities): number {
  return Object.values(entities).reduce((total, list) => total + list.length, 0)
}

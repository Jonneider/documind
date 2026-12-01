import { z } from 'zod'
import type { Settings } from './types'

export const DEFAULT_SETTINGS: Settings = {
  topK: 6,
  alpha: 0.65,
  useModel: false,
  llm: {
    enabled: false,
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
  },
}

const settingsSchema = z.object({
  topK: z.number().int().min(2).max(12).catch(6),
  alpha: z.number().min(0).max(1).catch(0.65),
  useModel: z.boolean().catch(false),
  llm: z
    .object({
      enabled: z.boolean().catch(false),
      baseUrl: z.string().catch(DEFAULT_SETTINGS.llm.baseUrl),
      apiKey: z.string().catch(''),
      model: z.string().catch(DEFAULT_SETTINGS.llm.model),
    })
    .catch(DEFAULT_SETTINGS.llm),
})

/** Acepta datos viejos o corruptos y cae a valores seguros. */
export function parseSettings(value: unknown): Settings {
  const result = settingsSchema.safeParse(value ?? {})
  return result.success ? result.data : DEFAULT_SETTINGS
}

export function describeEmbedding(mode: 'model' | 'lexical'): string {
  return mode === 'model' ? 'Modelo semántico' : 'Embedding léxico'
}

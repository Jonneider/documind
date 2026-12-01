import type { SearchHit, Settings } from './types'

/**
 * Respuesta opcional con un LLM compatible con la API de OpenAI.
 * DocuMind usa el mismo contexto recuperado; el modelo solo redacta.
 */
export async function answerWithLlm(
  question: string,
  hits: SearchHit[],
  config: Settings['llm'],
  signal?: AbortSignal,
): Promise<string> {
  if (!config.baseUrl.trim()) throw new Error('Configura la URL del proveedor en Ajustes.')
  if (!config.model.trim()) throw new Error('Configura el nombre del modelo en Ajustes.')

  const context = hits
    .map(
      (hit, index) =>
        `[${index + 1}] ${hit.docTitle} · fragmento ${hit.chunkIndex + 1}\n${hit.text}`,
    )
    .join('\n\n')

  const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`
  const response = await fetch(endpoint, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      ...(config.apiKey.trim() ? { Authorization: `Bearer ${config.apiKey.trim()}` } : {}),
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.2,
      max_tokens: 600,
      messages: [
        {
          role: 'system',
          content:
            'Eres un asistente documental. Responde en español, en 2-4 frases, usando solo el contexto proporcionado. Cita las fuentes con su número entre corchetes, por ejemplo [1]. Si el contexto no responde la pregunta, dilo con claridad y no inventes datos.',
        },
        {
          role: 'user',
          content: `Contexto:\n${context}\n\nPregunta: ${question}`,
        },
      ],
    }),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(
      `El proveedor respondió ${response.status}. ${detail.slice(0, 180)}`.trim(),
    )
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const content = payload.choices?.[0]?.message?.content?.trim()
  if (!content) throw new Error('El proveedor devolvió una respuesta vacía.')
  return content
}

export function llmIsConfigured(config: Settings['llm']): boolean {
  return config.enabled && Boolean(config.baseUrl.trim()) && Boolean(config.model.trim())
}

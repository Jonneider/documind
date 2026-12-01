let extractorPromise: Promise<unknown> | null = null

export const MODEL_ID = 'Xenova/all-MiniLM-L6-v2'
export const MODEL_DIMS = 384

export interface ModelStatus {
  file?: string
  progress: number
  status: string
}

export interface ModelRuntime {
  embed: (texts: string[]) => Promise<number[][]>
}

/**
 * Carga perezosa de un modelo de embeddings (all-MiniLM-L6-v2, 384 dims)
 * con transformers.js. Se ejecuta en el navegador: el texto no sale del equipo.
 */
export async function loadModel(onStatus?: (status: ModelStatus) => void): Promise<void> {
  if (extractorPromise) return extractorPromise.then(() => undefined)

  extractorPromise = (async () => {
    const { pipeline, env } = await import('@huggingface/transformers')
    env.allowLocalModels = false
    env.useBrowserCache = true
    if (env.backends?.onnx?.wasm) {
      env.backends.onnx.wasm.numThreads = 1
      env.backends.onnx.wasm.wasmPaths =
        'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/'
    }
    return pipeline('feature-extraction', MODEL_ID, {
      dtype: 'q8',
      progress_callback: (info: { status?: string; file?: string; progress?: number }) => {
        onStatus?.({
          file: info.file,
          status: info.status ?? 'progress',
          progress: typeof info.progress === 'number' ? info.progress / 100 : 0,
        })
      },
    })
  })()

  try {
    await extractorPromise
  } catch (error) {
    extractorPromise = null
    throw error
  }
}

export function isModelReady(): boolean {
  return extractorPromise !== null
}

interface TensorLike {
  dims: number[]
  data: Float32Array | number[]
}

export async function embedWithModel(
  texts: string[],
  onProgress?: (ratio: number) => void,
): Promise<number[][]> {
  await loadModel()
  const extractor = (await extractorPromise) as (
    input: string[],
    options: Record<string, unknown>,
  ) => Promise<TensorLike>

  const batchSize = 8
  const vectors: number[][] = []

  for (let start = 0; start < texts.length; start += batchSize) {
    const batch = texts.slice(start, start + batchSize)
    const output = await extractor(batch, { pooling: 'mean', normalize: true })
    const dims = output.dims
    const width = dims[dims.length - 1] ?? MODEL_DIMS
    const data = output.data
    for (let row = 0; row < batch.length; row += 1) {
      const vector = Array.from({ length: width }, (_, column) => Number(data[row * width + column] ?? 0))
      vectors.push(vector)
    }
    onProgress?.(Math.min(1, (start + batch.length) / texts.length))
  }

  return vectors
}

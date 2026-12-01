import { useEffect, useState } from 'react'
import {
  BrainCircuit,
  Database,
  KeyRound,
  Loader2,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Badge, Button, Card, Progress, SectionTitle, Switch, inputClass, Spinner } from '@/components/ui'
import { formatBytes, formatNumber } from '@/lib/format'
import { embedWithModel, isModelReady, loadModel, MODEL_ID } from '@/lib/model'
import { clearWorkspace, totals, updateLlm, updateSettings, useAppState } from '@/lib/store'
import { pushToast } from '@/lib/toast'
import { cn } from '@/lib/format'

type ModelState = 'idle' | 'loading' | 'ready' | 'error'

export function SettingsPage() {
  const { settings, documents } = useAppState()
  const stats = totals()

  const [modelState, setModelState] = useState<ModelState>(isModelReady() ? 'ready' : 'idle')
  const [modelProgress, setModelProgress] = useState(0)
  const [modelLabel, setModelLabel] = useState('')
  const [llmForm, setLlmForm] = useState(settings.llm)
  const [showKey, setShowKey] = useState(false)
  const [clearing, setClearing] = useState(false)

  useEffect(() => {
    setLlmForm(settings.llm)
  }, [settings.llm])

  async function testModel(): Promise<void> {
    setModelState('loading')
    setModelProgress(0)
    setModelLabel('Iniciando descarga')
    try {
      await loadModel((status) => {
        setModelProgress(status.progress)
        setModelLabel(
          status.file
            ? `${status.status === 'progress' ? 'Descargando' : status.status} ${status.file}`
            : 'Preparando modelo',
        )
      })
      const [vector] = await embedWithModel(['prueba local de embeddings'])
      if (!vector || vector.length === 0) throw new Error('El modelo no devolvió un vector.')
      setModelState('ready')
      setModelProgress(1)
      setModelLabel(`${vector.length} dimensiones`)
      updateSettings({ useModel: true })
      pushToast('Modelo listo. Los próximos documentos usarán embeddings semánticos.', 'success')
    } catch (error) {
      setModelState('error')
      setModelLabel(error instanceof Error ? error.message : 'Error al cargar')
      pushToast('No se pudo cargar el modelo. Revisa la conexión a Hugging Face.', 'error')
    }
  }

  function saveLlm(): void {
    updateLlm({
      ...llmForm,
      baseUrl: llmForm.baseUrl.trim(),
      model: llmForm.model.trim(),
      apiKey: llmForm.apiKey.trim(),
    })
    pushToast('Configuración del LLM guardada.', 'success')
  }

  return (
    <div className="animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-mint/80">
            Configuración
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-chalk sm:text-3xl">
            Ajustes del espacio
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-mist">
            Todo se guarda en IndexedDB. Puedes cambiar el motor de recuperación sin volver a subir
            tus documentos.
          </p>
        </div>
        <Badge tone="mint">
          <Database className="size-3" />
          {stats.documents} docs · {stats.chunks} fragmentos
        </Badge>
      </div>

      <div className="mt-7 space-y-5">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-violet/25 bg-violet/10 text-violet">
              <BrainCircuit className="size-5" />
            </span>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-chalk">Embeddings</h2>
                <Badge tone={settings.useModel ? 'violet' : 'neutral'}>
                  {settings.useModel ? 'modelo activo' : 'léxico'}
                </Badge>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-mist">
                <span className="font-mono text-xs text-chalk">{MODEL_ID}</span> aporta similitud
                semántica real (384 dimensiones). El modo léxico usa feature hashing sobre unigramas
                y bigramas: más simple, determinista y sin descargas.
              </p>

              <div className="mt-4 rounded-xl border border-line-soft bg-canvas/40 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs text-mist">
                    {modelState === 'loading' ? (
                      <Loader2 className="size-3.5 animate-spin text-mint" />
                    ) : modelState === 'ready' ? (
                      <Sparkles className="size-3.5 text-mint" />
                    ) : (
                      <BrainCircuit className="size-3.5 text-mist" />
                    )}
                    {modelState === 'loading'
                      ? modelLabel || 'Cargando modelo…'
                      : modelState === 'ready'
                        ? `Listo · ${modelLabel || 'modelo en memoria'}`
                        : modelState === 'error'
                          ? modelLabel
                          : 'El modelo aún no se ha descargado'}
                  </span>
                  <div className="flex items-center gap-2">
                    {modelState === 'ready' && settings.useModel && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          updateSettings({ useModel: false })
                          pushToast('Los nuevos documentos usarán embeddings léxicos.', 'info')
                        }}
                      >
                        Usar léxico
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant={settings.useModel ? 'secondary' : 'primary'}
                      onClick={() => void testModel()}
                      loading={modelState === 'loading'}
                    >
                      {settings.useModel ? 'Probar modelo' : 'Descargar y activar'}
                    </Button>
                  </div>
                </div>
                {(modelState === 'loading' || modelProgress > 0) && (
                  <Progress
                    value={modelProgress}
                    tone="violet"
                    className={cn('mt-3', modelState !== 'loading' && 'opacity-60')}
                  />
                )}
                <p className="mt-2 text-[10px] leading-relaxed text-mist">
                  Descarga aproximada: 23 MB (q8), con caché del navegador. Los documentos ya
                  indexados conservan su modo; elimínalos y vuelve a subirlos para cambiar de motor.
                </p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-mint/25 bg-mint/10 text-mint">
              <SlidersHorizontal className="size-5" />
            </span>
            <div className="flex-1">
              <h2 className="text-base font-semibold text-chalk">Recuperación</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-mist">
                Controla cuántos fragmentos se recuperan y cuánto pesa cada señal.
              </p>

              <div className="mt-4 space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="topk" className="font-medium text-chalk">
                      Fragmentos recuperados (top-k)
                    </label>
                    <span className="font-mono text-mint">{settings.topK}</span>
                  </div>
                  <input
                    id="topk"
                    type="range"
                    min={2}
                    max={12}
                    step={1}
                    value={settings.topK}
                    onChange={(event) => updateSettings({ topK: Number(event.target.value) })}
                    className="mt-2 w-full accent-mint"
                  />
                  <p className="mt-1 text-[11px] text-mist">
                    Más fragmentos amplían el contexto; demasiados diluyen la respuesta.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="alpha" className="font-medium text-chalk">
                      Peso semántico (α)
                    </label>
                    <span className="font-mono text-mint">{settings.alpha.toFixed(2)}</span>
                  </div>
                  <input
                    id="alpha"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.alpha}
                    onChange={(event) => updateSettings({ alpha: Number(event.target.value) })}
                    className="mt-2 w-full accent-mint"
                  />
                  <p className="mt-1 text-[11px] text-mist">
                    α = 1 usa solo similitud vectorial; α = 0 usa solo BM25 (coincidencia de
                    términos). 0,65 es un buen punto medio.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-amber/25 bg-amber/10 text-amber">
              <KeyRound className="size-5" />
            </span>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-chalk">LLM opcional</h2>
                <Badge tone={llmForm.enabled ? 'amber' : 'neutral'}>
                  {llmForm.enabled ? 'activado' : 'desactivado'}
                </Badge>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-mist">
                Conecta cualquier proveedor compatible con la API de OpenAI para redactar la
                respuesta final. DocuMind le envía únicamente los fragmentos recuperados y tu
                pregunta.
              </p>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-line-soft bg-canvas/40 px-3.5 py-3">
                <div>
                  <p className="text-sm text-chalk">Usar LLM para redactar</p>
                  <p className="text-[11px] text-mist">Si falla, se responde de forma extractiva.</p>
                </div>
                <Switch
                  checked={llmForm.enabled}
                  onChange={(enabled) => setLlmForm((current) => ({ ...current, enabled }))}
                  label="Activar LLM"
                />
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium text-mist">
                    URL base
                  </span>
                  <input
                    className={inputClass}
                    value={llmForm.baseUrl}
                    onChange={(event) =>
                      setLlmForm((current) => ({ ...current, baseUrl: event.target.value }))
                    }
                    placeholder="https://api.openai.com/v1"
                    spellCheck={false}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium text-mist">Modelo</span>
                  <input
                    className={inputClass}
                    value={llmForm.model}
                    onChange={(event) =>
                      setLlmForm((current) => ({ ...current, model: event.target.value }))
                    }
                    placeholder="gpt-4o-mini"
                    spellCheck={false}
                  />
                </label>
              </div>

              <label className="mt-3 block">
                <span className="mb-1.5 block text-[11px] font-medium text-mist">
                  Clave de API (opcional para proveedores locales)
                </span>
                <div className="flex gap-2">
                  <input
                    className={inputClass}
                    type={showKey ? 'text' : 'password'}
                    value={llmForm.apiKey}
                    onChange={(event) =>
                      setLlmForm((current) => ({ ...current, apiKey: event.target.value }))
                    }
                    placeholder="sk-…"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <Button variant="secondary" onClick={() => setShowKey((value) => !value)}>
                    {showKey ? 'Ocultar' : 'Ver'}
                  </Button>
                </div>
              </label>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button onClick={saveLlm}>
                  <Save className="size-4" />
                  Guardar configuración
                </Button>
                <p className="text-[10px] text-mist">
                  La clave se guarda en IndexedDB y solo se envía al proveedor configurado.
                </p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-rose/25 bg-rose/10 text-rose">
              <Database className="size-5" />
            </span>
            <div className="flex-1">
              <h2 className="text-base font-semibold text-chalk">Datos del espacio</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-mist">
                {documents.length === 0
                  ? 'No hay documentos guardados. La biblioteca está vacía.'
                  : `${formatNumber(stats.words)} palabras y ${formatBytes(stats.bytes)} de archivos originales, repartidos en ${stats.chunks} fragmentos.`}
              </p>
              <div className="mt-4">
                {clearing ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs text-rose">
                      Se eliminarán los {documents.length} documentos y sus vectores. No se puede
                      deshacer.
                    </p>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        clearWorkspace()
                        setClearing(false)
                        pushToast('Se eliminaron todos los documentos del espacio.', 'info')
                      }}
                    >
                      Sí, borrar todo
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setClearing(false)}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setClearing(true)}
                    disabled={documents.length === 0}
                  >
                    <Trash2 className="size-4" />
                    Borrar todos los documentos
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Card>

        <section>
          <SectionTitle
            eyebrow="Bajo el capó"
            title="Stack y límites"
            description="Decisiones técnicas detrás de DocuMind, sin cajas negras."
          />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Card className="p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-chalk">
                <RotateCcw className="size-3.5 text-mint" />
                Pipeline
              </p>
              <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-mist">
                <li>PDF y texto con pdf.js; fragmentos de 1100 caracteres con solapamiento de 160.</li>
                <li>Embeddings con mean pooling y normalización L2.</li>
                <li>Fusión lineal de coseno y BM25 Okapi, ambos normalizados por min-max.</li>
                <li>Respuesta extractiva con citas y cobertura de términos de la pregunta.</li>
              </ul>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-chalk">
                <Database className="size-3.5 text-violet" />
                Stack
              </p>
              <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-mist">
                <li>React 19, TypeScript, Vite y Tailwind CSS 4.</li>
                <li>transformers.js con all-MiniLM-L6-v2 (q8) para el modelo local.</li>
                <li>IndexedDB con idb-keyval; Zod valida la configuración guardada.</li>
                <li>Vitest para el núcleo y Playwright para el flujo completo.</li>
              </ul>
            </Card>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-mist">
            Límites conocidos: los PDF escaneados necesitan OCR antes de subirse; el modelo
            semántico requiere conexión la primera vez; los documentos y la configuración quedan
            atados a este navegador.
          </p>
        </section>
      </div>

      {modelState === 'loading' && (
        <div className="pointer-events-none fixed bottom-4 right-4 hidden items-center gap-2 rounded-xl border border-line bg-panel/90 px-3 py-2 text-xs text-mist shadow-xl lg:flex">
          <Spinner className="size-4" />
          {modelLabel}
        </div>
      )}
    </div>
  )
}

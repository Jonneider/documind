import { useRef, useState, type DragEvent } from 'react'
import { AlertTriangle, Check, FileText, Loader2, UploadCloud, X } from 'lucide-react'
import { buildDocument } from '@/lib/ingest'
import { addDocument, useAppState } from '@/lib/store'
import { extractText, readableError } from '@/lib/pdf'
import { pushToast } from '@/lib/toast'
import { cn, formatBytes } from '@/lib/format'
import { Button, Progress } from './ui'

type ItemStatus = 'waiting' | 'extracting' | 'indexing' | 'done' | 'error'

interface QueueItem {
  id: string
  name: string
  size: number
  status: ItemStatus
  progress: number
  message: string
}

const MAX_BYTES = 20 * 1024 * 1024

function titleFromName(name: string): string {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\w/, (letter) => letter.toUpperCase())
}

function itemId(): string {
  return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function Uploader() {
  const { settings } = useAppState()
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  const [queue, setQueue] = useState<QueueItem[]>([])
  const queueRef = useRef<QueueItem[]>([])
  const filesRef = useRef(new Map<string, File>())
  const runningRef = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function commit(next: QueueItem[]): void {
    queueRef.current = next
    setQueue(next)
  }

  function update(id: string, patch: Partial<QueueItem>): void {
    commit(queueRef.current.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  async function processQueue(): Promise<void> {
    if (runningRef.current) return
    runningRef.current = true
    try {
      for (;;) {
        const next = queueRef.current.find((item) => item.status === 'waiting')
        if (!next) break
        const file = filesRef.current.get(next.id)
        if (!file) {
          update(next.id, { status: 'error', message: 'Archivo no disponible' })
          continue
        }

        try {
          update(next.id, { status: 'extracting', progress: 0.05, message: 'Extrayendo texto' })
          const extracted = await extractText(file, (progress) =>
            update(next.id, {
              status: 'extracting',
              progress: 0.05 + (progress.page / Math.max(1, progress.pages)) * 0.25,
              message: `Leyendo página ${progress.page} de ${progress.pages}`,
            }),
          )

          const result = await buildDocument(
            {
              title: titleFromName(file.name),
              fileName: file.name,
              mime: file.type || 'application/octet-stream',
              size: file.size,
              pages: extracted.pages,
              text: extracted.text,
            },
            {
              useModel: settingsRef.current.useModel,
              onStatus: (status) =>
                update(next.id, {
                  status: 'indexing',
                  progress: status.ratio,
                  message: status.message,
                }),
            },
          )

          addDocument(result.document, result.chunks)
          update(next.id, {
            status: 'done',
            progress: 1,
            message: `${result.document.chunkCount} fragmentos · ${result.document.wordCount.toLocaleString('es-VE')} palabras`,
          })
          pushToast(`«${result.document.title}» quedó listo para consultar.`, 'success')
          if (result.warning) pushToast(result.warning, 'info')
          filesRef.current.delete(next.id)
        } catch (error) {
          update(next.id, { status: 'error', progress: 0, message: readableError(error) })
          pushToast(`No se pudo indexar «${file.name}».`, 'error')
        }
      }
    } finally {
      runningRef.current = false
    }

    window.setTimeout(() => {
      commit(queueRef.current.filter((item) => item.status !== 'done'))
    }, 4500)
  }

  function accept(files: FileList | File[]): void {
    const incoming = Array.from(files)
    if (incoming.length === 0) return

    const fresh: QueueItem[] = []
    for (const file of incoming) {
      if (file.size > MAX_BYTES) {
        pushToast(`«${file.name}» supera el límite de 20 MB.`, 'error')
        continue
      }
      if (!/\.(pdf|txt|md|markdown|csv|json|log)$/i.test(file.name)) {
        pushToast(`«${file.name}» no es un formato soportado.`, 'error')
        continue
      }
      const id = itemId()
      filesRef.current.set(id, file)
      fresh.push({
        id,
        name: file.name,
        size: file.size,
        status: 'waiting',
        progress: 0,
        message: 'En cola',
      })
    }

    if (fresh.length === 0) return
    commit([...queueRef.current, ...fresh])
    pushToast(
      fresh.length === 1 ? 'Procesando el documento…' : `Procesando ${fresh.length} documentos…`,
      'info',
    )
    void processQueue()
  }

  function handleDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault()
    setDragging(false)
    accept(event.dataTransfer.files)
  }

  const busy = queue.some((item) => item.status === 'extracting' || item.status === 'indexing')

  return (
    <div className="space-y-3">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'relative overflow-hidden rounded-2xl border border-dashed px-6 py-9 text-center transition',
          dragging
            ? 'border-mint/70 bg-mint/[0.07]'
            : 'border-line bg-panel/50 hover:border-mint/35 hover:bg-panel/70',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.txt,.md,.markdown,.csv,.json,.log,application/pdf,text/*"
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) accept(event.target.files)
            event.target.value = ''
          }}
        />
        <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-mint/20 bg-mint/10 text-mint">
          {busy ? <Loader2 className="size-5 animate-spin" /> : <UploadCloud className="size-5" />}
        </div>
        <p className="mt-3 text-sm font-medium text-chalk">
          Arrastra tus PDFs aquí o{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-mint underline decoration-mint/40 underline-offset-4 transition hover:decoration-mint"
          >
            selecciona archivos
          </button>
        </p>
        <p className="mt-1.5 text-xs text-mist">
          PDF, TXT, Markdown o CSV · hasta 20 MB · el texto se procesa en tu navegador
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
            <UploadCloud className="size-4" />
            Añadir documentos
          </Button>
          {busy && <span className="font-mono text-[11px] text-mist">{queue.length} en cola</span>}
        </div>
      </div>

      {queue.length > 0 && (
        <ul className="space-y-2" aria-label="Cola de procesamiento">
          {queue.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-line-soft bg-panel/70 px-3.5 py-3"
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-lg border',
                    item.status === 'error'
                      ? 'border-rose/25 bg-rose/10 text-rose'
                      : item.status === 'done'
                        ? 'border-mint/25 bg-mint/10 text-mint'
                        : 'border-line bg-white/5 text-mist',
                  )}
                >
                  {item.status === 'done' ? (
                    <Check className="size-4" />
                  ) : item.status === 'error' ? (
                    <AlertTriangle className="size-4" />
                  ) : item.status === 'waiting' ? (
                    <FileText className="size-4" />
                  ) : (
                    <Loader2 className="size-4 animate-spin" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <p className="truncate text-sm text-chalk">{item.name}</p>
                    <span className="shrink-0 font-mono text-[10px] text-mist">
                      {formatBytes(item.size)}
                    </span>
                  </div>
                  <p
                    className={cn(
                      'mt-0.5 truncate text-xs',
                      item.status === 'error' ? 'text-rose' : 'text-mist',
                    )}
                  >
                    {item.message}
                  </p>
                  {item.status !== 'done' && item.status !== 'error' && (
                    <Progress value={item.progress} className="mt-2" />
                  )}
                </div>
                {item.status === 'error' && (
                  <button
                    type="button"
                    onClick={() => commit(queueRef.current.filter((entry) => entry.id !== item.id))}
                    className="rounded-md p-1 text-mist transition hover:text-chalk"
                    aria-label={`Quitar ${item.name}`}
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

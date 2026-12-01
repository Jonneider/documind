import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  AtSign,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Coins,
  FileText,
  Fingerprint,
  Link2,
  MessagesSquare,
  Phone,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Badge, Button, Card, EmptyState, SectionTitle } from '@/components/ui'
import { formatBytes, formatDate, formatNumber } from '@/lib/format'
import { removeDocument, useAppState } from '@/lib/store'
import { pushToast } from '@/lib/toast'
import type { Entities } from '@/lib/types'

const ENTITY_GROUPS: Array<{ key: keyof Entities; label: string; icon: typeof AtSign; tone: string }> = [
  { key: 'emails', label: 'Correos', icon: AtSign, tone: 'text-mint' },
  { key: 'urls', label: 'Enlaces', icon: Link2, tone: 'text-sky' },
  { key: 'dates', label: 'Fechas', icon: CalendarDays, tone: 'text-violet' },
  { key: 'amounts', label: 'Montos', icon: Coins, tone: 'text-amber' },
  { key: 'phones', label: 'Teléfonos', icon: Phone, tone: 'text-mint' },
  { key: 'ids', label: 'Identificadores', icon: Fingerprint, tone: 'text-rose' },
]

export function DocumentPage() {
  const { docId = '' } = useParams()
  const navigate = useNavigate()
  const { documents, chunks: allChunks } = useAppState()
  const document = documents.find((entry) => entry.id === docId)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [confirming, setConfirming] = useState(false)
  const [showAllChunks, setShowAllChunks] = useState(false)

  if (!document) {
    return (
      <EmptyState
        icon={<FileText className="size-6" />}
        title="Documento no encontrado"
        description="Puede que se haya eliminado de este navegador. Vuelve a la biblioteca para ver los documentos disponibles."
        action={
          <Link to="/">
            <Button variant="secondary">
              <ArrowLeft className="size-4" />
              Volver a la biblioteca
            </Button>
          </Link>
        }
      />
    )
  }

  const chunks = allChunks.filter((chunk) => chunk.docId === document.id)
  const visibleChunks = showAllChunks ? chunks : chunks.slice(0, 6)
  const entityCount = Object.values(document.entities).reduce((total, list) => total + list.length, 0)

  function toggleChunk(id: string): void {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="animate-rise">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs text-mist transition hover:text-chalk"
      >
        <ArrowLeft className="size-3.5" />
        Biblioteca
      </Link>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold leading-tight tracking-tight text-chalk sm:text-3xl">
            {document.title}
          </h1>
          <p className="mt-1.5 truncate font-mono text-xs text-mist">{document.fileName}</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Badge tone={document.embedding === 'model' ? 'violet' : 'neutral'}>
              <Sparkles className="size-3" />
              {document.embedding === 'model' ? 'embeddings semánticos' : 'embeddings léxicos'}
            </Badge>
            <Badge tone="neutral">{document.pages} páginas</Badge>
            <Badge tone="neutral">{document.chunkCount} fragmentos</Badge>
            <Badge tone="neutral">{formatNumber(document.wordCount)} palabras</Badge>
            <Badge tone="neutral">{formatBytes(document.size)}</Badge>
            <Badge tone="neutral">{formatDate(document.createdAt)}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/chat?doc=${document.id}`}>
            <Button>
              <MessagesSquare className="size-4" />
              Preguntar
            </Button>
          </Link>
          {confirming ? (
            <div className="flex items-center gap-1.5">
              <Button
                variant="danger"
                size="md"
                onClick={() => {
                  removeDocument(document.id)
                  pushToast(`«${document.title}» se eliminó.`, 'info')
                  navigate('/')
                }}
              >
                Confirmar
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Cancelar
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              onClick={() => setConfirming(true)}
              aria-label="Eliminar documento"
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </header>

      <div className="mt-7 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mint/80">
              Resumen extractivo
            </p>
            <Badge tone="mint">TextRank ligero</Badge>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-chalk/90">{document.summary}</p>
          <p className="mt-4 border-t border-line-soft pt-3 text-[11px] text-mist">
            Generado con las oraciones de mayor densidad de términos, sin enviar el texto a
            ningún modelo externo.
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet/80">
            Palabras clave
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {document.keywords.length === 0 && (
              <span className="text-sm text-mist">Sin términos dominantes.</span>
            )}
            {document.keywords.map((keyword) => (
              <span
                key={keyword}
                className="rounded-lg border border-violet/20 bg-violet/10 px-2 py-1 font-mono text-[11px] text-violet"
              >
                {keyword}
              </span>
            ))}
          </div>
          <p className="mt-4 border-t border-line-soft pt-3 text-[11px] text-mist">
            Frecuencia de términos con bonus de posición inicial.
          </p>
        </Card>
      </div>

      <section className="mt-8">
        <SectionTitle
          eyebrow="Metadatos"
          title="Entidades detectadas"
          description="Extracción por patrones: útil para revisar contactos, fechas y montos de un vistazo."
          action={<Badge tone="neutral">{entityCount} en total</Badge>}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ENTITY_GROUPS.map((group) => {
            const values = document.entities[group.key]
            return (
              <Card key={group.key} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-medium text-chalk">
                    <group.icon className={`size-3.5 ${group.tone}`} />
                    {group.label}
                  </span>
                  <span className="font-mono text-[10px] text-mist">{values.length}</span>
                </div>
                <ul className="mt-2.5 space-y-1">
                  {values.length === 0 && (
                    <li className="text-xs text-mist/70">Sin coincidencias</li>
                  )}
                  {values.slice(0, 6).map((value) => (
                    <li key={value} className="break-words font-mono text-[11px] leading-relaxed text-mist">
                      {value}
                    </li>
                  ))}
                  {values.length > 6 && (
                    <li className="text-[11px] text-mist/70">+{values.length - 6} más</li>
                  )}
                </ul>
              </Card>
            )
          })}
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle
          eyebrow="Índice"
          title={`Fragmentos (${chunks.length})`}
          description="Así se dividió el documento para la recuperación. Cada fragmento tiene su propio vector."
        />
        <div className="mt-4 space-y-3">
          {visibleChunks.map((chunk) => {
            const isExpanded = expanded.has(chunk.id)
            const long = chunk.text.length > 380
            return (
              <Card key={chunk.id} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-line bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-mint">
                    #{String(chunk.index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-mono text-[10px] text-mist">
                    {formatNumber(chunk.tokens)} palabras · caracteres {chunk.start}–{chunk.end}
                  </span>
                </div>
                <p
                  className={`mt-2.5 whitespace-pre-wrap text-[13px] leading-relaxed text-mist ${
                    !isExpanded && long ? 'line-clamp-4' : ''
                  }`}
                >
                  {chunk.text}
                </p>
                {long && (
                  <button
                    type="button"
                    onClick={() => toggleChunk(chunk.id)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] text-mint transition hover:text-mint/80"
                  >
                    {isExpanded ? (
                      <>
                        Mostrar menos <ChevronUp className="size-3" />
                      </>
                    ) : (
                      <>
                        Leer completo <ChevronDown className="size-3" />
                      </>
                    )}
                  </button>
                )}
              </Card>
            )
          })}
        </div>
        {chunks.length > 6 && (
          <div className="mt-4 text-center">
            <Button variant="ghost" onClick={() => setShowAllChunks((value) => !value)}>
              {showAllChunks ? 'Mostrar menos fragmentos' : `Ver los ${chunks.length} fragmentos`}
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}

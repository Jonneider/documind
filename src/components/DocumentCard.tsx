import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, FileText, MessagesSquare, Sparkles, Trash2 } from 'lucide-react'
import type { DocumentRecord } from '@/lib/types'
import { removeDocument } from '@/lib/store'
import { pushToast } from '@/lib/toast'
import { formatBytes, formatDate, formatNumber } from '@/lib/format'
import { Badge, Card } from './ui'

export function DocumentCard({ document }: { document: DocumentRecord }) {
  const [confirming, setConfirming] = useState(false)

  return (
    <Card className="group flex h-full flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:border-mint/30 hover:shadow-[0_20px_60px_-30px_rgb(94_234_212/0.35)]">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-panel-soft text-mint">
          <FileText className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <Link
            to={`/doc/${document.id}`}
            className="line-clamp-2 text-[15px] font-semibold leading-snug text-chalk transition hover:text-mint"
          >
            {document.title}
          </Link>
          <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-wide text-mist">
            {document.pages} pág. · {formatNumber(document.wordCount)} palabras
          </p>
        </div>
      </div>

      <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-mist">{document.summary}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {document.keywords.slice(0, 4).map((keyword) => (
          <span
            key={keyword}
            className="rounded-md border border-line-soft bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-mist"
          >
            {keyword}
          </span>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <Badge tone={document.embedding === 'model' ? 'violet' : 'neutral'}>
          <Sparkles className="size-3" />
          {document.embedding === 'model' ? 'semántico' : 'léxico'}
        </Badge>
        <Badge tone="neutral">{document.chunkCount} fragmentos</Badge>
        <Badge tone="neutral">{formatBytes(document.size)}</Badge>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line-soft pt-3.5">
        <span className="font-mono text-[10px] text-mist">{formatDate(document.createdAt)}</span>
        <div className="flex items-center gap-1">
          <Link
            to={`/chat?doc=${document.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs text-mist transition hover:bg-white/5 hover:text-mint"
          >
            <MessagesSquare className="size-3.5" />
            Preguntar
          </Link>
          <Link
            to={`/doc/${document.id}`}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs text-mist transition hover:bg-white/5 hover:text-chalk"
          >
            Abrir
            <ArrowUpRight className="size-3.5" />
          </Link>
          {confirming ? (
            <span className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  removeDocument(document.id)
                  pushToast(`«${document.title}» se eliminó del espacio.`, 'info')
                }}
                className="rounded-md bg-rose/15 px-2 py-1 text-[11px] font-medium text-rose transition hover:bg-rose/25"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-md px-1.5 py-1 text-[11px] text-mist transition hover:text-chalk"
              >
                No
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="grid size-8 place-items-center rounded-lg text-mist transition hover:bg-rose/10 hover:text-rose"
              aria-label={`Eliminar ${document.title}`}
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      </div>
    </Card>
  )
}

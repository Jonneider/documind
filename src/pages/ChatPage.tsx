import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowUp,
  BookOpen,
  Bot,
  CircleAlert,
  FileText,
  MessagesSquare,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import { Badge, Button, Card, EmptyState, Spinner } from '@/components/ui'
import { buildExtractiveAnswer } from '@/lib/answer'
import { cn, formatMs, percent } from '@/lib/format'
import { answerWithLlm, llmIsConfigured } from '@/lib/llm'
import { embedQuery } from '@/lib/query'
import { SAMPLE_QUESTIONS } from '@/lib/sample'
import { searchChunks } from '@/lib/search'
import { getState, useAppState } from '@/lib/store'
import { truncate } from '@/lib/text'
import type { Answer, Citation, EmbeddingMode } from '@/lib/types'

interface Turn {
  id: string
  question: string
  pending: boolean
  answer?: Answer
  error?: string
  note?: string
}

function turnId(): string {
  return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function AnswerBody({ text }: { text: string }) {
  const parts = text.split(/(\[\d+\])/g)
  return (
    <p className="whitespace-pre-wrap text-sm leading-relaxed text-chalk/90">
      {parts.map((part, index) =>
        /^\[\d+\]$/.test(part) ? (
          <sup
            key={index}
            className="mx-0.5 rounded bg-mint/10 px-1 py-0.5 align-super font-mono text-[10px] text-mint"
          >
            {part.slice(1, -1)}
          </sup>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </p>
  )
}

function SourceCard({ citation }: { citation: Citation }) {  return (
    <div className="rounded-xl border border-line-soft bg-white/[0.02] p-3">
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/doc/${citation.docId}`}
          className="line-clamp-1 text-xs font-medium text-chalk transition hover:text-mint"
        >
          {citation.docTitle}
        </Link>
        <span className="shrink-0 font-mono text-[10px] text-mint">{percent(citation.score)}</span>
      </div>
      <p className="mt-0.5 font-mono text-[10px] text-mist">
        fragmento {citation.chunkIndex + 1}
      </p>
      <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-[11px] leading-relaxed text-mist">
        {citation.text}
      </p>
      <div className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full bg-mint/70"
          style={{ width: `${Math.round(Math.min(1, Math.max(0, citation.score)) * 100)}%` }}
        />
      </div>
    </div>
  )
}

export function ChatPage() {
  const { documents, settings } = useAppState()
  const [searchParams] = useSearchParams()
  const initialDoc = searchParams.get('doc')

  const [turns, setTurns] = useState<Turn[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (initialDoc) setSelected([initialDoc])
  }, [initialDoc])

  const modelDocs = documents.filter((document) => document.embedding === 'model')
  const queryMode: EmbeddingMode = settings.useModel && modelDocs.length > 0 ? 'model' : 'lexical'
  const compatible = documents.filter((document) => document.embedding === queryMode)
  const hidden = documents.length - compatible.length

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [turns])

  const lastAnswer = [...turns].reverse().find((turn) => turn.answer)?.answer

  async function ask(raw: string): Promise<void> {
    const question = raw.trim()
    if (!question || busy) return

    setBusy(true)
    setInput('')
    const id = turnId()
    setTurns((current) => [...current, { id, question, pending: true }])

    const started = performance.now()
    try {
      const state = getState()
      const embedding = await embedQuery(question, queryMode)
      const docsInMode = state.documents.filter(
        (document) => document.embedding === embedding.mode,
      )
      const allowed = new Set(docsInMode.map((document) => document.id))
      const chosen = selected.length > 0 ? selected.filter((docId) => allowed.has(docId)) : [...allowed]

      if (chosen.length === 0) {
        throw new Error(
          'No hay documentos indexados en este modo de búsqueda. Añade un documento o ajusta la configuración.',
        )
      }

      const titles = new Map(state.documents.map((document) => [document.id, document.title]))
      const chosenSet = new Set(chosen)
      const pool = state.chunks
        .filter((chunk) => chosenSet.has(chunk.docId))
        .map((chunk) => ({ ...chunk, docTitle: titles.get(chunk.docId) ?? 'Documento' }))

      const hits = searchChunks(question, embedding.vector, pool, {
        topK: state.settings.topK,
        alpha: state.settings.alpha,
        docIds: chosen,
      })
      const extractive = buildExtractiveAnswer(question, hits)

      let text = extractive.text
      let answerMode: Answer['mode'] = 'extractive'
      let note = embedding.warning

      if (llmIsConfigured(state.settings.llm) && hits.length > 0) {
        try {
          text = await answerWithLlm(question, hits, state.settings.llm)
          answerMode = 'llm'
        } catch (error) {
          const detail = error instanceof Error ? error.message : 'error desconocido'
          note = `${note ? `${note} ` : ''}No se pudo usar el LLM (${detail}). Se muestra la respuesta extractiva local.`
        }
      }

      const citations: Citation[] =
        answerMode === 'llm'
          ? hits.slice(0, 4).map((hit) => ({
              docId: hit.docId,
              docTitle: hit.docTitle,
              chunkIndex: hit.chunkIndex,
              text: truncate(hit.text, 320),
              score: hit.score,
            }))
          : extractive.citations

      const answer: Answer = {
        question,
        text,
        citations,
        mode: answerMode,
        coverage: extractive.coverage,
        tookMs: performance.now() - started,
      }

      setTurns((current) =>
        current.map((turn) => (turn.id === id ? { ...turn, pending: false, answer, note } : turn)),
      )
    } catch (error) {
      setTurns((current) =>
        current.map((turn) =>
          turn.id === id
            ? {
                ...turn,
                pending: false,
                error: error instanceof Error ? error.message : 'No se pudo responder.',
              }
            : turn,
        ),
      )
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-mint/80">
            Consulta
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-chalk sm:text-3xl">
            Pregunta a tu biblioteca
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-mist">
            Respuestas con citas del fragmento exacto. La recuperación combina similitud
            semántica y BM25; el LLM es opcional.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={queryMode === 'model' ? 'violet' : 'mint'}>
            <Sparkles className="size-3" />
            {queryMode === 'model' ? 'semántico' : 'léxico'}
          </Badge>
          <Badge tone="neutral">top {settings.topK}</Badge>
          <Badge tone="neutral">α {settings.alpha.toFixed(2)}</Badge>
          <Link
            to="/settings"
            className="inline-flex h-7 items-center gap-1 rounded-full border border-line px-2.5 text-[11px] text-mist transition hover:border-mint/30 hover:text-chalk"
          >
            <Settings2 className="size-3" />
            Ajustes
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_326px]">
        <div className="flex min-h-[560px] flex-col">
          <div
            ref={scrollRef}
            className="max-h-[62vh] flex-1 space-y-4 overflow-y-auto pr-1"
            aria-live="polite"
          >
            {turns.length === 0 ? (
              documents.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="size-6" />}
                  title="Primero necesitas documentos"
                  description="Sube un PDF en la biblioteca o carga los ejemplos. Después podrás preguntar en lenguaje natural y ver de dónde sale cada respuesta."
                  action={
                    <Link to="/">
                      <Button>
                        <FileText className="size-4" />
                        Ir a la biblioteca
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <Card className="p-6">
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-mint/20 bg-mint/10 text-mint">
                      <Bot className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-chalk">
                        Hola. Tengo {documents.length} documento
                        {documents.length === 1 ? '' : 's'} indexado
                        {documents.length === 1 ? '' : 's'}.
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-mist">
                        Pregúntame por plazos, montos, responsables o fechas. Cada respuesta cita
                        el fragmento del que sale.
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    {SAMPLE_QUESTIONS.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => void ask(question)}
                        className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/40 px-3.5 py-3 text-left text-[13px] text-mist transition hover:border-mint/35 hover:text-chalk"
                      >
                        <span>{question}</span>
                        <ArrowUp className="size-3.5 shrink-0 rotate-45 text-mist transition group-hover:text-mint" />
                      </button>
                    ))}
                  </div>
                </Card>
              )
            ) : (
              turns.map((turn) => (
                <div key={turn.id} className="space-y-3">
                  <div className="flex items-start justify-end gap-2.5">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-mint/20 bg-mint/[0.08] px-4 py-2.5 text-sm text-chalk">
                      {turn.question}
                    </div>
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-panel-soft text-mist">
                      <User className="size-4" />
                    </span>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-mint/20 bg-mint/10 text-mint">
                      <Bot className="size-4" />
                    </span>
                    <Card className="min-w-0 flex-1 p-4">
                      {turn.pending && (
                        <div className="flex items-center gap-2 text-sm text-mist">
                          <Spinner className="size-4" />
                          Recuperando fragmentos y redactando…
                        </div>
                      )}

                      {turn.error && (
                        <div className="flex items-start gap-2 text-sm text-rose">
                          <CircleAlert className="mt-0.5 size-4 shrink-0" />
                          {turn.error}
                        </div>
                      )}

                      {turn.answer && (
                        <>
                          <AnswerBody text={turn.answer.text} />
                          {turn.answer.citations.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {turn.answer.citations.map((citation, index) => (
                                <Link
                                  key={`${citation.docId}-${citation.chunkIndex}`}
                                  to={`/doc/${citation.docId}`}
                                  className="inline-flex max-w-full items-center gap-1 rounded-md border border-line bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-mist transition hover:border-mint/30 hover:text-mint"
                                >
                                  <span className="font-mono text-mint">[{index + 1}]</span>
                                  <span className="truncate">{citation.docTitle}</span>
                                </Link>
                              ))}
                            </div>
                          )}
                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line-soft pt-2.5 text-[10px] text-mist">
                            <Badge tone={turn.answer.mode === 'llm' ? 'violet' : 'mint'}>
                              {turn.answer.mode === 'llm' ? 'LLM + RAG' : 'extractiva'}
                            </Badge>
                            <span className="font-mono">
                              cobertura {percent(turn.answer.coverage)}
                            </span>
                            <span className="font-mono">· {formatMs(turn.answer.tookMs)}</span>
                            <span className="ml-auto font-mono">
                              {turn.answer.citations.length} fuente
                              {turn.answer.citations.length === 1 ? '' : 's'}
                            </span>
                          </div>
                          {turn.note && (
                            <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber/20 bg-amber/[0.06] px-2.5 py-2 text-[11px] leading-relaxed text-amber/90">
                              <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                              {turn.note}
                            </p>
                          )}
                        </>
                      )}
                    </Card>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            className="sticky bottom-0 mt-4 rounded-2xl border border-line bg-panel/90 p-2.5 shadow-2xl shadow-black/30 backdrop-blur"
            onSubmit={(event) => {
              event.preventDefault()
              void ask(input)
            }}
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    void ask(input)
                  }
                }}
                rows={2}
                placeholder="Pregunta sobre tus documentos…"
                aria-label="Pregunta"
                className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-2 py-2.5 text-sm text-chalk placeholder:text-mist/60 focus:outline-none"
              />
              <Button type="submit" size="md" loading={busy} disabled={!input.trim() || busy}>
                {busy ? 'Buscando' : 'Preguntar'}
                {!busy && <ArrowUp className="size-4" />}
              </Button>
            </div>
            <div className="flex items-center justify-between px-2 pb-1 pt-1.5 text-[10px] text-mist">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-3 text-mint" />
                El historial vive solo en esta pestaña.
              </span>
              <span className="hidden font-mono sm:inline">Enter envía · Shift+Enter salto</span>
            </div>
          </form>
        </div>

        <aside className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist">
                Documentos
              </p>
              <span className="font-mono text-[10px] text-mist">
                {selected.length === 0 ? 'todos' : `${selected.length} activos`}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelected([])}
                aria-pressed={selected.length === 0}
                className={cn(
                  'rounded-lg border px-2 py-1 text-[11px] transition',
                  selected.length === 0
                    ? 'border-mint/30 bg-mint/10 text-mint'
                    : 'border-line text-mist hover:text-chalk',
                )}
              >
                Todos
              </button>
              {compatible.map((document) => {
                const active = selected.includes(document.id)
                return (
                  <button
                    key={document.id}
                    type="button"
                    onClick={() =>
                      setSelected((current) =>
                        current.includes(document.id)
                          ? current.filter((id) => id !== document.id)
                          : [...current, document.id],
                      )
                    }
                    aria-pressed={active}
                    title={document.title}
                    className={cn(
                      'max-w-full truncate rounded-lg border px-2 py-1 text-[11px] transition',
                      active
                        ? 'border-mint/30 bg-mint/10 text-mint'
                        : 'border-line text-mist hover:text-chalk',
                    )}
                  >
                    {document.title}
                  </button>
                )
              })}
            </div>
            {hidden > 0 && (
              <p className="mt-3 text-[10px] leading-relaxed text-mist">
                {hidden} documento{hidden === 1 ? '' : 's'} indexado
                {hidden === 1 ? '' : 's'} con otro tipo de embedding no se consulta
                {hidden === 1 ? '' : 'n'} en este modo.
              </p>
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2">
              <Search className="size-3.5 text-mint" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist">
                Fuentes de la última respuesta
              </p>
            </div>
            <div className="mt-3 space-y-2">
              {lastAnswer && lastAnswer.citations.length > 0 ? (
                lastAnswer.citations.map((citation) => (
                  <SourceCard
                    key={`${citation.docId}-${citation.chunkIndex}`}
                    citation={citation}
                  />
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-line px-3 py-8 text-center">
                  <MessagesSquare className="mx-auto size-5 text-mist/60" />
                  <p className="mt-2 text-[11px] leading-relaxed text-mist">
                    Haz una pregunta para ver aquí los fragmentos recuperados y su puntuación.
                  </p>
                </div>
              )}
            </div>
          </Card>

          <div className="rounded-xl border border-line-soft bg-white/[0.02] px-3.5 py-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-chalk">
              <Sparkles className="size-3.5 text-violet" />
              {llmIsConfigured(settings.llm) ? 'LLM conectado' : 'Modo extractivo'}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-mist">
              {llmIsConfigured(settings.llm)
                ? `Las respuestas se redactan con ${settings.llm.model}, usando solo el contexto recuperado.`
                : 'Las respuestas se construyen con las oraciones más relevantes de los fragmentos. Sin coste ni claves.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Boxes,
  BrainCircuit,
  FileSearch,
  Files,
  Layers,
  MessagesSquare,
  ScissorsLineDashed,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { DocumentCard } from '@/components/DocumentCard'
import { Uploader } from '@/components/Uploader'
import { Badge, Button, Card, EmptyState, SectionTitle, Stat } from '@/components/ui'
import { formatBytes, formatNumber } from '@/lib/format'
import { seedSamples } from '@/lib/sample'
import { totals, useAppState } from '@/lib/store'
import { pushToast } from '@/lib/toast'

const PIPELINE = [
  { icon: Files, label: 'PDF / texto', hint: 'extracción con pdf.js' },
  { icon: ScissorsLineDashed, label: 'Fragmentos', hint: '1100 caracteres, solapados' },
  { icon: Boxes, label: 'Vectores', hint: '384 dims o hashing léxico' },
  { icon: MessagesSquare, label: 'Respuesta', hint: 'con citas verificables' },
]

const STEPS = [
  {
    icon: FileSearch,
    title: 'Extrae',
    text: 'pdf.js lee cada página en el navegador. También acepta TXT, Markdown y CSV.',
  },
  {
    icon: ScissorsLineDashed,
    title: 'Fragmenta',
    text: 'Divide por párrafos y oraciones, con solapamiento para no perder contexto.',
  },
  {
    icon: BrainCircuit,
    title: 'Indexa',
    text: 'Calcula embeddings con un modelo local o con hashing léxico, y los guarda en IndexedDB.',
  },
  {
    icon: ShieldCheck,
    title: 'Responde',
    text: 'Combina similitud semántica y BM25, y cita el fragmento exacto de cada idea.',
  },
]

export function LibraryPage() {
  const { documents, settings } = useAppState()
  const stats = totals()
  const [seeding, setSeeding] = useState(false)
  const [seedLabel, setSeedLabel] = useState('')

  async function loadSamples(): Promise<void> {
    if (seeding) return
    setSeeding(true)
    try {
      await seedSamples((done, total, title) => setSeedLabel(`${done}/${total} · ${title}`))
      pushToast('Documentos de ejemplo indexados. Prueba una pregunta.', 'success')
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'No se pudieron cargar los ejemplos.', 'error')
    } finally {
      setSeeding(false)
      setSeedLabel('')
    }
  }

  return (
    <div className="pb-4">
      <section className="animate-rise">
        <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <Badge tone="mint">
              <Sparkles className="size-3" />
              RAG que corre en tu navegador
            </Badge>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight text-chalk sm:text-5xl">
              Tus documentos,
              <br />
              <span className="text-gradient">con memoria.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-mist">
              Sube un contrato, un manual o un acta. DocuMind los fragmenta, los indexa con
              embeddings y responde tus preguntas citando el pasaje exacto. Sin subir nada a un
              servidor.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/chat">
                <Button size="lg">
                  Preguntar a mis documentos
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
              <a href="#documentos">
                <Button size="lg" variant="secondary">
                  <Files className="size-4" />
                  {documents.length === 0 ? 'Empezar con un PDF' : 'Añadir otro documento'}
                </Button>
              </a>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-mist">
              <ShieldCheck className="size-3.5 text-mint" />
              Los vectores y el texto viven en IndexedDB, dentro de este equipo.
            </p>
          </div>

          <Card className="relative overflow-hidden p-5">
            <div className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-mint/10 blur-3xl" />
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-mist">
                Flujo de indexación
              </p>
              <span className="flex items-center gap-1.5 font-mono text-[10px] text-mint">
                <span className="size-1.5 rounded-full bg-mint animate-pulse-soft" />
                local
              </span>
            </div>
            <ol className="mt-4 space-y-2.5">
              {PIPELINE.map((step, index) => (
                <li key={step.label} className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-white/[0.03] text-mint">
                    <step.icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-chalk">{step.label}</p>
                    <p className="truncate font-mono text-[10px] text-mist">{step.hint}</p>
                  </div>
                  {index < PIPELINE.length - 1 && (
                    <span className="font-mono text-[10px] text-mist/40" aria-hidden>
                      →
                    </span>
                  )}
                </li>
              ))}
            </ol>
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line-soft pt-4">
              <div>
                <p className="font-mono text-xl font-semibold text-chalk">{stats.documents}</p>
                <p className="text-[10px] uppercase tracking-wide text-mist">documentos</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-chalk">{stats.chunks}</p>
                <p className="text-[10px] uppercase tracking-wide text-mist">fragmentos</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-chalk">
                  {settings.useModel ? '384' : '256'}
                </p>
                <p className="text-[10px] uppercase tracking-wide text-mist">dims</p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section id="documentos" className="mt-14 scroll-mt-24">
        <SectionTitle
          eyebrow="Biblioteca"
          title="Tus documentos"
          description="Cada archivo se procesa una vez: después las búsquedas son instantáneas y funcionan sin conexión."
          action={
            documents.length > 0 ? (
              <div className="flex items-center gap-2">
                <Badge tone="neutral">
                  <Layers className="size-3" />
                  {formatNumber(stats.words)} palabras
                </Badge>
                <Badge tone="neutral">{formatBytes(stats.bytes)}</Badge>
              </div>
            ) : undefined
          }
        />

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Documentos" value={stats.documents} hint="en este navegador" />
          <Stat label="Fragmentos" value={stats.chunks} hint="listos para recuperar" />
          <Stat label="Palabras" value={formatNumber(stats.words)} hint="texto extraído" />
          <Stat
            label="Motor"
            value={settings.useModel ? 'Semántico' : 'Léxico'}
            hint={settings.useModel ? 'all-MiniLM-L6-v2' : 'hashing + BM25'}
            tone={settings.useModel ? 'violet' : 'mint'}
          />
        </div>

        <div className="mt-6">
          <Uploader />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => void loadSamples()} loading={seeding}>
            <Sparkles className="size-4" />
            Cargar documentos de ejemplo
          </Button>
          {seeding && <span className="font-mono text-[11px] text-mist">{seedLabel}</span>}
        </div>

        <div className="mt-7">
          {documents.length === 0 ? (
            <EmptyState
              icon={<Files className="size-6" />}
              title="Todavía no hay documentos"
              description="Arrastra un PDF arriba o carga los ejemplos para ver la recuperación híbrida en acción. Los ejemplos incluyen un contrato, una política de cobranza, un acta y un manual."
              action={
                <Button onClick={() => void loadSamples()} loading={seeding}>
                  <Sparkles className="size-4" />
                  Cargar ejemplos
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {documents.map((document) => (
                <DocumentCard key={document.id} document={document} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-16">
        <SectionTitle
          eyebrow="Cómo funciona"
          title="Cuatro pasos, cero servidores"
          description="El mismo pipeline que usarías con un backend, pero ejecutado en el hilo del navegador y persistido en IndexedDB."
        />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <Card key={step.title} className="p-5">
              <div className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-xl border border-line bg-panel-soft text-mint">
                  <step.icon className="size-4" />
                </span>
                <span className="font-mono text-xs text-line">0{index + 1}</span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-chalk">{step.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-mist">{step.text}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}

import { NavLink, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Code2, LibraryBig, MessagesSquare, Settings2, Sparkles } from 'lucide-react'
import { cn } from '@/lib/format'
import { useAppState } from '@/lib/store'

const REPO_URL = 'https://github.com/Jonneider/documind'

const NAV = [
  { to: '/', label: 'Biblioteca', icon: LibraryBig, end: true },
  { to: '/chat', label: 'Preguntar', icon: MessagesSquare, end: false },
  { to: '/settings', label: 'Ajustes', icon: Settings2, end: false },
]

export function Layout({ children }: { children: ReactNode }) {
  const { settings, documents } = useAppState()
  const location = useLocation()
  const isDemo = import.meta.env.VITE_DEMO === '1'

  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 grid-fade" aria-hidden />

      <header className="sticky top-0 z-40 border-b border-line-soft/80 bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <NavLink to="/" className="group flex items-center gap-2.5" aria-label="DocuMind, inicio">
            <span className="grid size-9 place-items-center rounded-xl border border-mint/25 bg-mint/10 text-mint transition group-hover:border-mint/50">
              <Sparkles className="size-[18px]" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[15px] font-semibold tracking-tight text-chalk">DocuMind</span>
              <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-mist">
                RAG local
              </span>
            </span>
          </NavLink>

          <nav className="ml-4 hidden items-center gap-1 sm:flex" aria-label="Principal">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm transition',
                    isActive
                      ? 'bg-white/[0.06] text-chalk'
                      : 'text-mist hover:bg-white/5 hover:text-chalk',
                  )
                }
              >
                <item.icon className="size-4" />
                {item.label}
                {item.to === '/chat' && documents.length > 0 && (
                  <span className="ml-0.5 rounded-full bg-mint/15 px-1.5 py-0.5 font-mono text-[10px] text-mint">
                    {documents.length}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span
              className="hidden items-center gap-1.5 rounded-full border border-line bg-panel-soft/70 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wide text-mist md:inline-flex"
              title="Los documentos y vectores se guardan en IndexedDB, en tu navegador."
            >
              <span className="size-1.5 rounded-full bg-mint animate-pulse-soft" />
              {settings.useModel ? 'modelo + léxico' : 'léxico'} · IndexedDB
            </span>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="grid size-9 place-items-center rounded-lg text-mist transition hover:bg-white/5 hover:text-chalk"
              aria-label="Ver el código en GitHub"
            >
              <Code2 className="size-[18px]" />
            </a>
          </div>
        </div>

        <nav
          className="flex items-center gap-1 overflow-x-auto border-t border-line-soft/60 px-4 py-2 sm:hidden"
          aria-label="Principal móvil"
        >
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-xs transition',
                  isActive ? 'bg-white/[0.07] text-chalk' : 'text-mist',
                )
              }
            >
              <item.icon className="size-3.5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {isDemo && (
        <div className="border-b border-amber/15 bg-amber/[0.06]">
          <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-2 text-xs text-amber/90 sm:px-6">
            <span className="rounded bg-amber/15 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide">
              Demo
            </span>
            Estás en la versión estática: los documentos de ejemplo se cargan solos y todo se guarda
            en tu navegador.
          </div>
        </div>
      )}

      <main key={location.pathname} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {children}
      </main>

      <footer className="border-t border-line-soft/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-mist sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            DocuMind · Jonneider Almeida — el texto de tus documentos no sale de este navegador.
          </p>
          <p className="font-mono">
            {documents.length} documento{documents.length === 1 ? '' : 's'} · React 19 · transformers.js
          </p>
        </div>
      </footer>
    </div>
  )
}

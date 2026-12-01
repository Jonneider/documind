import { useEffect, useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { FileQuestion, Loader2, Sparkles } from 'lucide-react'
import { Layout } from '@/components/Layout'
import { Toaster } from '@/components/Toaster'
import { Button, EmptyState } from '@/components/ui'
import { LibraryPage } from '@/pages/LibraryPage'
import { DocumentPage } from '@/pages/DocumentPage'
import { ChatPage } from '@/pages/ChatPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { isDemoMode, seedSamples } from '@/lib/sample'
import { getState, hydrate } from '@/lib/store'

let bootStarted = false

export default function App() {
  const [status, setStatus] = useState<'booting' | 'seeding' | 'ready'>('booting')

  useEffect(() => {
    if (bootStarted) return
    bootStarted = true

    void (async () => {
      await hydrate()
      if (isDemoMode() && getState().documents.length === 0) {
        setStatus('seeding')
        try {
          await seedSamples()
        } catch {
          // Si falla la carga de ejemplos, la biblioteca queda vacía y operable.
        }
      }
      setStatus('ready')
    })()
  }, [])

  if (status !== 'ready') {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="flex flex-col items-center text-center">
          <div className="relative grid size-16 place-items-center rounded-2xl border border-mint/25 bg-mint/10 text-mint">
            <Sparkles className="size-7" />
            <span className="absolute inset-0 rounded-2xl border border-mint/20 animate-ping" />
          </div>
          <h1 className="mt-5 text-lg font-semibold tracking-tight text-chalk">DocuMind</h1>
          <p className="mt-1.5 flex items-center gap-2 text-sm text-mist">
            <Loader2 className="size-3.5 animate-spin" />
            {status === 'seeding'
              ? 'Preparando los documentos de ejemplo…'
              : 'Abriendo tu espacio local…'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <>
      <Layout>
        <Routes>
          <Route path="/" element={<LibraryPage />} />
          <Route path="/doc/:docId" element={<DocumentPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route
            path="*"
            element={
              <EmptyState
                icon={<FileQuestion className="size-6" />}
                title="Esta página no existe"
                description="Puede que el enlace esté mal escrito o que la sección se haya movido."
                action={
                  <Link to="/">
                    <Button variant="secondary">Volver a la biblioteca</Button>
                  </Link>
                }
              />
            }
          />
        </Routes>
      </Layout>
      <Toaster />
    </>
  )
}

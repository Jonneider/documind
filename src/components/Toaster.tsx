import { useEffect, useState } from 'react'
import { AlertTriangle, Check, Info, X } from 'lucide-react'
import { dismissToast, useToasts, type ToastTone } from '@/lib/toast'
import { cn } from '@/lib/format'

const TONES: Record<ToastTone, { icon: typeof Info; className: string }> = {
  success: { icon: Check, className: 'border-mint/30 bg-mint/10 text-mint' },
  error: { icon: AlertTriangle, className: 'border-rose/30 bg-rose/10 text-rose' },
  info: { icon: Info, className: 'border-sky/30 bg-sky/10 text-sky' },
}

export function Toaster() {
  const toasts = useToasts()

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const tone = TONES[toast.tone]
        const Icon = tone.icon
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl shadow-black/40 backdrop-blur',
              'bg-panel/95',
              tone.className,
            )}
          >
            <Icon className="mt-0.5 size-4 shrink-0" />
            <p className="flex-1 text-chalk">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-0.5 text-mist transition hover:text-chalk"
              aria-label="Cerrar aviso"
            >
              <X className="size-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

/** Retrasa la visibilidad de un bloque para animaciones de entrada. */
export function useMounted(delay = 0): boolean {
  const [mounted, setMounted] = useState(delay === 0)
  useEffect(() => {
    if (delay === 0) return
    const timer = window.setTimeout(() => setMounted(true), delay)
    return () => window.clearTimeout(timer)
  }, [delay])
  return mounted
}

import { useSyncExternalStore } from 'react'

export type ToastTone = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  message: string
  tone: ToastTone
}

let toasts: Toast[] = []
let sequence = 0
const listeners = new Set<() => void>()

function emit(next: Toast[]): void {
  toasts = next
  for (const listener of listeners) listener()
}

export function pushToast(message: string, tone: ToastTone = 'info'): void {
  const id = (sequence += 1)
  emit([...toasts, { id, message, tone }])
  if (typeof window !== 'undefined') {
    window.setTimeout(() => dismissToast(id), 4800)
  }
}

export function dismissToast(id: number): void {
  emit(toasts.filter((toast) => toast.id !== id))
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => toasts,
    () => toasts,
  )
}

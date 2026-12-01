import type { ComponentProps, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/format'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-mint text-canvas font-semibold hover:bg-mint/90 active:bg-mint/80 shadow-[0_8px_30px_-12px_rgb(94_234_212/0.7)]',
  secondary:
    'bg-panel-soft text-chalk border border-line hover:border-mint/40 hover:bg-panel-soft/70',
  outline: 'border border-line text-mist hover:text-chalk hover:border-mint/40',
  ghost: 'text-mist hover:text-chalk hover:bg-white/5',
  danger: 'border border-rose/30 bg-rose/10 text-rose hover:bg-rose/20',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2.5 rounded-xl',
}

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  )
}

type BadgeTone = 'mint' | 'violet' | 'amber' | 'rose' | 'sky' | 'neutral'

const BADGE_TONES: Record<BadgeTone, string> = {
  mint: 'border-mint/25 bg-mint/10 text-mint',
  violet: 'border-violet/25 bg-violet/10 text-violet',
  amber: 'border-amber/25 bg-amber/10 text-amber',
  rose: 'border-rose/25 bg-rose/10 text-rose',
  sky: 'border-sky/25 bg-sky/10 text-sky',
  neutral: 'border-line bg-white/5 text-mist',
}

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none tracking-wide',
        BADGE_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Card({
  className,
  children,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      className={cn('rounded-2xl border border-line-soft bg-panel/80', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export function Progress({
  value,
  className,
  tone = 'mint',
}: {
  value: number
  className?: string
  tone?: 'mint' | 'violet'
}) {
  const safe = Math.min(1, Math.max(0, value))
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-white/8', className)}>
      <div
        className={cn('h-full rounded-full transition-[width] duration-300', tone === 'mint' ? 'bg-mint' : 'bg-violet')}
        style={{ width: `${safe * 100}%` }}
      />
    </div>
  )
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'border-mint/40 bg-mint/80' : 'border-line bg-white/8',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 size-4.5 rounded-full bg-canvas shadow transition-transform',
          checked ? 'translate-x-[22px] bg-canvas' : 'translate-x-0.5 bg-mist',
        )}
      />
    </button>
  )
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('size-5 animate-spin text-mint', className)} />
}

export function Stat({
  label,
  value,
  hint,
  tone = 'mint',
}: {
  label: string
  value: ReactNode
  hint?: string
  tone?: BadgeTone
}) {
  return (
    <div className="rounded-xl border border-line-soft bg-white/[0.02] px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-mist">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-chalk">{value}</p>
      {hint && <p className={cn('mt-0.5 text-xs', tone === 'mint' ? 'text-mint/80' : 'text-mist')}>{hint}</p>}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-line bg-panel-soft text-mint">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-chalk">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-mist">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export const inputClass =
  'w-full rounded-xl border border-line bg-canvas/60 px-3.5 py-2.5 text-sm text-chalk placeholder:text-mist/60 transition focus:border-mint/50 focus:bg-canvas/80'

export function SectionTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-mint/80">
            {eyebrow}
          </p>
        )}
        <h2 className="text-xl font-semibold tracking-tight text-chalk sm:text-2xl">{title}</h2>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-mist">{description}</p>}
      </div>
      {action}
    </div>
  )
}

import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '../lib/cn'
import type { ToastMessage } from '../lib/types'

export const PANEL =
  'rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]'

export const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink shadow-[0_1px_1px_rgba(15,23,42,0.02)] transition placeholder:text-slate-400 focus:border-steel focus:outline-none focus:ring-2 focus:ring-sky-100'

export const SELECT_CLASS =
  'w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 py-2 pr-8 text-sm text-ink shadow-[0_1px_1px_rgba(15,23,42,0.02)] transition focus:border-steel focus:outline-none focus:ring-2 focus:ring-sky-100'

export const LABEL_CLASS =
  'mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500'

type BadgeTone = 'slate' | 'steel' | 'emerald' | 'amber' | 'rose' | 'navy' | 'outline'

const BADGE_TONES: Record<BadgeTone, string> = {
  slate: 'border-slate-200 bg-slate-50 text-slate-600',
  steel: 'border-sky-200 bg-sky-50 text-steel',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-700',
  rose: 'border-rose-200 bg-rose-50 text-rose-700',
  navy: 'border-slate-700 bg-slate-800 text-white',
  outline: 'border-white/20 bg-white/5 text-slate-300',
}

export function Badge({
  children,
  tone = 'slate',
  dot = false,
  className,
}: {
  children: ReactNode
  tone?: BadgeTone
  dot?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em]',
        BADGE_TONES[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  )
}

type ButtonVariant = 'primary' | 'steel' | 'secondary' | 'ghost'
type ButtonSize = 'sm' | 'md'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border border-ink bg-ink text-white shadow-[0_1px_2px_rgba(15,23,42,0.15)] hover:bg-slate-800 hover:border-slate-800',
  steel:
    'border border-steel bg-steel text-white shadow-[0_1px_2px_rgba(3,105,161,0.18)] hover:bg-sky-800 hover:border-sky-800',
  secondary:
    'border border-slate-300 bg-white text-slate-700 shadow-[0_1px_1px_rgba(15,23,42,0.03)] hover:border-slate-400 hover:bg-slate-50',
  ghost: 'border border-transparent text-slate-600 hover:bg-slate-100 hover:text-ink',
}

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-2.5 text-xs',
  md: 'h-10 gap-2 px-4 text-sm',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:opacity-45',
        BUTTON_SIZES[size],
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function SectionIntro({
  index,
  eyebrow,
  title,
  description,
  actions,
}: {
  index: string
  eyebrow: string
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] tracking-[0.24em] text-steel">{index}</span>
          <span className="h-px w-7 bg-slate-300" />
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
            {eyebrow}
          </span>
        </div>
        <h1 className="mt-3 font-serif text-[30px] leading-[1.1] tracking-[-0.02em] text-ink sm:text-[36px]">
          {title}
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  )
}

export function CardHeading({
  title,
  description,
  icon,
  actions,
}: {
  title: string
  description?: string
  icon?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        {icon ? (
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
          {description ? <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p> : null}
        </div>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  )
}

type MetricTone = 'default' | 'emerald' | 'steel' | 'amber' | 'rose'

const METRIC_ICON_TONES: Record<MetricTone, string> = {
  default: 'border-slate-200 bg-slate-50 text-slate-500',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-600',
  steel: 'border-sky-200 bg-sky-50 text-steel',
  amber: 'border-amber-200 bg-amber-50 text-amber-600',
  rose: 'border-rose-200 bg-rose-50 text-rose-600',
}

export function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = 'default',
  className,
  flush = false,
}: {
  label: string
  value: ReactNode
  detail?: ReactNode
  icon?: ReactNode
  tone?: MetricTone
  className?: string
  flush?: boolean
}) {
  return (
    <div className={cn(flush ? 'bg-white' : PANEL, 'px-4 py-4', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">{label}</p>
        {icon ? (
          <span
            className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border',
              METRIC_ICON_TONES[tone],
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <div className="mt-2.5 font-serif text-[26px] leading-none tracking-[-0.02em] tabular-nums text-ink">
        {value}
      </div>
      {detail ? <div className="mt-1.5 text-[11px] leading-4 text-slate-500">{detail}</div> : null}
    </div>
  )
}

export function DataNote({ children }: { children: ReactNode }) {
  return (
    <p className="font-mono text-[10px] uppercase leading-4 tracking-[0.08em] text-slate-400">
      {children}
    </p>
  )
}

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[]
  onDismiss: (id: number) => void
}) {
  const toneStyles: Record<ToastMessage['tone'], { icon: ReactNode; accent: string }> = {
    success: {
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
      accent: 'border-l-emerald-500',
    },
    info: {
      icon: <Info className="h-4 w-4 text-steel" />,
      accent: 'border-l-sky-700',
    },
    warning: {
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
      accent: 'border-l-amber-500',
    },
  }

  return (
    <div className="pointer-events-none fixed bottom-5 left-4 z-[100] flex w-[min(92vw,360px)] flex-col gap-2 sm:left-6">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'animate-toast-in pointer-events-auto flex items-start gap-3 rounded-lg border border-slate-200 border-l-2 bg-white p-3.5 shadow-[0_12px_36px_rgba(15,23,42,0.14)]',
            toneStyles[toast.tone].accent,
          )}
        >
          <span className="mt-0.5 shrink-0">{toneStyles[toast.tone].icon}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink">{toast.title}</p>
            {toast.detail ? <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{toast.detail}</p> : null}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="shrink-0 rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}

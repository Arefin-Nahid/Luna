import { cloneElement, isValidElement, useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-xl border border-line bg-surface p-5 shadow-soft ${className}`}>{children}</section>
)

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'soft' | 'ghost' | 'danger'; loading?: boolean }
export const Button = ({ variant = 'primary', loading, className = '', disabled, children, ...p }: BtnProps) => {
  const v = {
    primary: 'bg-primary text-primary-fg hover:brightness-110 active:brightness-95',
    soft: 'bg-blush text-charcoal hover:brightness-95 dark:hover:brightness-125',
    ghost: 'text-charcoal/80 hover:bg-blush',
    danger: 'bg-danger text-primary-fg hover:brightness-110',
  }[variant]
  return (
    <button {...p} disabled={disabled || loading} aria-busy={loading || undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}>
      {loading && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  )
}

export const Chip = ({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) => (
  <button type="button" aria-pressed={!!active} onClick={onClick}
    className={`min-h-10 rounded-full border px-4 text-sm transition ${active ? 'border-primary bg-primary text-primary-fg' : 'border-line bg-surface text-charcoal hover:bg-blush'}`}>
    {children}
  </button>
)

/** Wraps a control with a label, hint and error; wires aria-invalid / aria-describedby to the control. */
export const Field = ({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactElement | ReactNode }) => {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, { 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })
    : children
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {control}
      {hint && !error && <span id={`${id}-hint`} className="mt-1 block text-xs text-charcoal/65">{hint}</span>}
      {error && <span id={`${id}-err`} role="alert" className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  )
}
export const inputCls = 'w-full min-h-11 rounded-lg border border-line bg-surface px-3.5 text-base text-charcoal outline-none transition placeholder:text-charcoal/40 focus:border-primary focus:ring-2 focus:ring-primary/30 aria-[invalid=true]:border-danger'

export const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
    className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-primary' : 'bg-charcoal/25'}`}>
    <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-surface shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
  </button>
)

export const PageHeader = ({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-2xl text-charcoal md:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-charcoal/70 md:text-base">{subtitle}</p>}
    </div>
    {action}
  </header>
)

export const SectionTitle = ({ children, aside }: { children: ReactNode; aside?: ReactNode }) => (
  <div className="mb-3 flex items-center justify-between gap-2">
    <h2 className="text-lg">{children}</h2>{aside}
  </div>
)

export const Badge = ({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'recorded' | 'estimate' | 'info' }) => {
  const t = { neutral: 'bg-blush text-charcoal', recorded: 'bg-sage/40 text-charcoal', estimate: 'bg-champagne/50 text-charcoal', info: 'bg-lavender/25 text-charcoal' }[tone]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${t}`}>{children}</span>
}

export const Notice = ({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'error' }) => (
  <div role={tone === 'error' ? 'alert' : 'note'}
    className={`rounded-lg px-4 py-3 text-sm ${tone === 'error' ? 'bg-danger-soft text-danger-ink' : tone === 'warn' ? 'bg-champagne/40' : 'bg-lavender/20'}`}>
    {children}
  </div>
)

export const Spinner = ({ label = 'Loading' }: { label?: string }) => (
  <div role="status" className="grid place-items-center p-10 text-charcoal/70">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-primary" />
    <span className="mt-3 text-sm">{label}…</span>
  </div>
)

export const Empty = ({ title, text, action }: { title: string; text: string; action?: ReactNode }) => (
  <div className="rounded-xl border border-dashed border-primary/40 p-8 text-center">
    <p className="text-lg font-semibold">{title}</p>
    <p className="mx-auto mt-2 max-w-md text-sm text-charcoal/70">{text}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
)

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>('input,textarea,select,button:not([aria-label="Close"])')?.focus(), 60)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose()
      if (e.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow; previous?.focus() }
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId}
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-ivory p-5 shadow-soft sm:rounded-2xl sm:p-6"
            initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id={titleId} className="text-xl">{title}</h2>
              <button aria-label="Close" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-blush"><X size={20} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

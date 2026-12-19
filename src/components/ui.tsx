import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-3xl border border-blush bg-white/80 p-5 shadow-soft ${className}`}>{children}</section>
)

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'soft' | 'ghost' | 'danger' }
export const Button = ({ variant = 'primary', className = '', ...p }: BtnProps) => {
  const v = {
    primary: 'bg-rose text-white hover:bg-[#c97b8a]',
    soft: 'bg-blush text-charcoal hover:bg-[#f2d9de]',
    ghost: 'text-charcoal/70 hover:bg-blush/60',
    danger: 'bg-[#b4505f] text-white hover:bg-[#9d4351]',
  }[variant]
  return <button {...p} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender ${v} ${className}`} />
}

export const Chip = ({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) => (
  <button type="button" aria-pressed={!!active} onClick={onClick}
    className={`min-h-9 rounded-full border px-4 text-sm transition focus-visible:outline-2 focus-visible:outline-lavender ${active ? 'border-rose bg-rose text-white' : 'border-blush bg-white text-charcoal hover:bg-blush/60'}`}>
    {children}
  </button>
)

export const Field = ({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-medium">{label}</span>
    {children}
    {hint && !error && <span className="mt-1 block text-xs text-charcoal/60">{hint}</span>}
    {error && <span role="alert" className="mt-1 block text-xs text-[#a23b4c]">{error}</span>}
  </label>
)
export const inputCls = 'w-full min-h-11 rounded-2xl border border-blush bg-white px-4 text-base outline-none focus:border-rose focus:ring-2 focus:ring-rose/30'

export const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
    className={`relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline-2 focus-visible:outline-lavender ${checked ? 'bg-rose' : 'bg-charcoal/20'}`}>
    <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
  </button>
)

export const PageHeader = ({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="font-display text-3xl text-charcoal md:text-4xl">{title}</h1>
      {subtitle && <p className="mt-1 text-charcoal/65">{subtitle}</p>}
    </div>
    {action}
  </header>
)

export const Notice = ({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'error' }) => (
  <div role={tone === 'error' ? 'alert' : 'note'}
    className={`rounded-2xl px-4 py-3 text-sm ${tone === 'error' ? 'bg-[#f8dde1] text-[#7d2a38]' : tone === 'warn' ? 'bg-champagne/50' : 'bg-lavender/20'}`}>
    {children}
  </div>
)

export const Spinner = ({ label = 'Loading' }: { label?: string }) => (
  <div role="status" className="grid place-items-center p-10 text-charcoal/60">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-blush border-t-rose" />
    <span className="mt-3 text-sm">{label}…</span>
  </div>
)

export const Empty = ({ title, text, action }: { title: string; text: string; action?: ReactNode }) => (
  <div className="rounded-3xl border border-dashed border-rose/40 p-8 text-center">
    <p className="font-display text-xl">{title}</p>
    <p className="mx-auto mt-2 max-w-md text-sm text-charcoal/65">{text}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
)

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/40 p-0 sm:items-center sm:p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div role="dialog" aria-modal="true" aria-label={title}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-ivory p-6 shadow-soft sm:rounded-3xl"
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl">{title}</h2>
              <button aria-label="Close" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full hover:bg-blush"><X size={20} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

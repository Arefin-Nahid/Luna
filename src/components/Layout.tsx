import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3, BookOpen, Bell, CalendarDays, Droplet, Heart, HeartHandshake, Home, Info, Lock, Menu,
  Moon, Smile, Sparkles, User, X, type LucideIcon,
} from 'lucide-react'
import { useData } from '../context/DataContext'
import { useReminderRunner, useShareSync } from '../hooks'

const NAV: { to: string; label: string; icon: LucideIcon; mobile?: boolean }[] = [
  { to: '/app', label: 'Today', icon: Home, mobile: true },
  { to: '/app/calendar', label: 'Calendar', icon: CalendarDays, mobile: true },
  { to: '/app/history', label: 'Periods', icon: Droplet },
  { to: '/app/fertility', label: 'Ovulation', icon: Sparkles },
  { to: '/app/symptoms', label: 'Symptoms', icon: Heart, mobile: true },
  { to: '/app/mood', label: 'Mood', icon: Smile },
  { to: '/app/analytics', label: 'Insights', icon: BarChart3, mobile: true },
  { to: '/app/learn', label: 'Learn', icon: BookOpen },
  { to: '/app/reminders', label: 'Reminders', icon: Bell },
  { to: '/app/profile', label: 'Profile', icon: User },
  { to: '/app/privacy', label: 'Privacy & security', icon: Lock },
  { to: '/app/partner', label: 'Partner support', icon: HeartHandshake },
  { to: '/app/about', label: 'About & disclaimer', icon: Info },
]

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm transition ${isActive ? 'bg-blush font-medium text-charcoal' : 'text-charcoal/70 hover:bg-blush/50'}`

function Welcome({ onDone }: { onDone: () => void }) {
  const { profile, prefs } = useData()
  useEffect(() => { const t = setTimeout(onDone, 2600); return () => clearTimeout(t) }, [onDone])
  return (
    <motion.button onClick={onDone} aria-label="Continue" className="fixed inset-0 z-[60] grid place-items-center bg-ivory text-center"
      initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }}>
        <Moon className="mx-auto text-rose" size={40} strokeWidth={1.5} />
        <p className="mt-5 font-display text-4xl text-charcoal">{prefs.greeting}</p>
        <p className="mt-2 text-charcoal/60">{profile?.preferredName}, a little space dedicated entirely to you.</p>
      </motion.div>
    </motion.button>
  )
}

export default function Layout() {
  const { prefs, error } = useData()
  const loc = useLocation()
  const [more, setMore] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [welcome, setWelcome] = useState(() => {
    try { return !sessionStorage.getItem('luna-welcomed') } catch { return true }
  })
  const showToast = useCallback((m: string) => setToast(m), [])
  useReminderRunner(showToast)
  useShareSync()
  useEffect(() => setMore(false), [loc.pathname])
  const doneWelcome = useCallback(() => {
    try { sessionStorage.setItem('luna-welcomed', '1') } catch { /* ignore */ }
    setWelcome(false)
  }, [])

  return (
    <div className="min-h-screen md:flex">
      <AnimatePresence>{welcome && prefs.welcomeScreen && <Welcome onDone={doneWelcome} />}</AnimatePresence>

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-blush bg-white/60 p-4 md:flex print:hidden">
        <div className="mb-6 flex items-center gap-2 px-3 pt-2">
          <Moon className="text-rose" size={24} strokeWidth={1.6} />
          <span className="font-display text-2xl">Luna</span>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto">
          {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.to === '/app'} className={linkCls}><n.icon size={18} />{n.label}</NavLink>)}
        </nav>
        <p className="px-3 pt-3 text-xs text-charcoal/50">Your body, your rhythm, your journey.</p>
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-6 md:px-10 md:pb-12 md:pt-10">
        <div className="mx-auto max-w-5xl">
          {error && <div role="alert" className="mb-4 rounded-2xl bg-[#f8dde1] px-4 py-3 text-sm text-[#7d2a38]">{error}</div>}
          <Outlet />
          <p className="mt-12 text-center text-xs text-charcoal/50 print:hidden">Luna offers estimates for wellness tracking, not medical advice or contraception.</p>
        </div>
      </main>

      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-blush bg-ivory/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden">
        {NAV.filter((n) => n.mobile).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/app'}
            className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive ? 'text-rose' : 'text-charcoal/60'}`}>
            <n.icon size={21} />{n.label}
          </NavLink>
        ))}
        <button onClick={() => setMore(true)} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] text-charcoal/60"><Menu size={21} />More</button>
      </nav>

      <AnimatePresence>
        {more && (
          <motion.div className="fixed inset-0 z-50 flex items-end bg-charcoal/40 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMore(false)}>
            <motion.div className="w-full rounded-t-3xl bg-ivory p-5" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} onClick={(e) => e.stopPropagation()}>
              <div className="mb-3 flex items-center justify-between"><span className="font-display text-xl">More</span>
                <button aria-label="Close menu" onClick={() => setMore(false)} className="grid h-10 w-10 place-items-center"><X /></button></div>
              <div className="grid grid-cols-2 gap-2">
                {NAV.filter((n) => !n.mobile).map((n) => <NavLink key={n.to} to={n.to} className={linkCls}><n.icon size={18} />{n.label}</NavLink>)}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div role="status" className="fixed inset-x-4 top-4 z-[70] mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl bg-charcoal px-4 py-3 text-sm text-white shadow-soft"
            initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>
            <span>{toast}</span><button onClick={() => setToast(null)} aria-label="Dismiss"><X size={16} /></button>
          </motion.div>
        )}
      </AnimatePresence>
      
    </div>
  )
}

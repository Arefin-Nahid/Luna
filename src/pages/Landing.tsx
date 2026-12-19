import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, Sparkles, HeartHandshake, LineChart, Download } from 'lucide-react'
import { Button } from '../components/ui'
import LunaMark from '../components/LunaMark'
import { MEDICAL_DISCLAIMER } from '../content/labels'
import { isNativeApp, RELEASES_URL } from '../lib/platform'

const features = [
  { icon: Sparkles, title: 'Learns your rhythm', text: 'Estimates come from your own cycles, never a fixed 28 days, and always show their uncertainty.' },
  { icon: LineChart, title: 'Gentle insights', text: 'Patterns appear only when your logs genuinely support them, never as a diagnosis.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'Your data lives under your account alone. Export or delete it any time.' },
  { icon: HeartHandshake, title: 'Shared only if you choose', text: 'An optional partner mode, off by default, where you decide exactly what is visible.' },
]

/** One-screen layout: fills the viewport on desktop (type scales with viewport height), scrolls naturally on small screens. */
export default function Landing() {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <header className="mx-auto flex w-full max-w-6xl shrink-0 items-center justify-between px-5 py-3 lg:py-[2vh]">
        <span className="flex items-center gap-2"><LunaMark size={36} /><span className="font-display text-2xl">Luna</span></span>
        <nav className="flex items-center gap-2"><Link to="/login"><Button variant="ghost">Sign in</Button></Link><Link to="/register"><Button>Begin</Button></Link></nav>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-6 px-5 py-4 lg:min-h-0 lg:gap-[5vh]">
        <section className="text-center">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs uppercase tracking-[0.25em] text-lavender sm:text-sm">Your body, your rhythm, your journey</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
            className="mx-auto mt-3 max-w-4xl text-balance font-display text-4xl leading-[1.1] sm:text-5xl lg:mt-[1.5vh] lg:text-[clamp(2.25rem,7.8vh,5rem)]">
            A little space dedicated <span className="text-rose">entirely to you</span>.
          </motion.h1>
          <p className="mx-auto mt-3 max-w-xl text-base text-charcoal/70 lg:mt-[2vh] lg:text-[clamp(0.9rem,2.5vh,1.25rem)]">
            Luna is a calm, caring companion for understanding your cycle, informed by established medical guidance and built around your privacy.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3 lg:mt-[3vh]">
            <Link to="/register"><Button className="px-8">Create your space</Button></Link>
            <Link to="/login"><Button variant="soft">I have an account</Button></Link>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4" aria-label="Features">
          {features.map((f) => (
            <div key={f.title} className="rounded-3xl border border-blush bg-white/70 p-4 shadow-soft lg:p-[clamp(0.9rem,2.6vh,1.75rem)]">
              <f.icon className="text-rose" strokeWidth={1.5} size={22} />
              <h2 className="mt-2 font-display text-lg lg:text-[clamp(1rem,2.8vh,1.4rem)]">{f.title}</h2>
              <p className="mt-1 text-sm leading-snug text-charcoal/70 lg:text-[clamp(0.75rem,2vh,1rem)]">{f.text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="shrink-0 px-5 py-3 text-center text-[11px] leading-snug text-charcoal/60 lg:py-[1.5vh]">
        <p className="mx-auto max-w-3xl">{MEDICAL_DISCLAIMER}</p>
        {!isNativeApp() && (
          <a href={RELEASES_URL} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1.5 text-rose underline">
            <Download size={13} />Get the Windows &amp; Android app
          </a>
        )}
      </footer>
    </div>
  )
}

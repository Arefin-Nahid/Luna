import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Moon, ShieldCheck, Sparkles, HeartHandshake, LineChart } from 'lucide-react'
import { Button } from '../components/ui'
import { MEDICAL_DISCLAIMER } from '../content/labels'

const features = [
  { icon: Sparkles, title: 'Learns your rhythm', text: 'Estimates come from your own recorded cycles, never a one-size-fits-all 28 days, and always show their uncertainty.' },
  { icon: LineChart, title: 'Gentle insights', text: 'Patterns appear only when your logs genuinely support them, and never as a diagnosis.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'Your data lives under your account alone. Export or delete everything, any time.' },
  { icon: HeartHandshake, title: 'Shared only if you choose', text: 'An optional partner mode, off by default, where you decide exactly what is visible.' },
]

export default function Landing() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <span className="flex items-center gap-2"><Moon className="text-rose" strokeWidth={1.6} /><span className="font-display text-2xl">Luna</span></span>
        <nav className="flex items-center gap-2"><Link to="/login"><Button variant="ghost">Sign in</Button></Link><Link to="/register"><Button>Begin</Button></Link></nav>
      </header>
      <main>
        <section className="mx-auto max-w-4xl px-5 pb-16 pt-12 text-center md:pt-24">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm uppercase tracking-[0.25em] text-lavender">Your body, your rhythm, your journey</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="mt-5 font-display text-5xl leading-tight md:text-7xl">
            A little space dedicated <span className="text-rose">entirely to you</span>.
          </motion.h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-charcoal/70">Luna is a calm, caring companion for understanding your cycle, informed by established medical guidance and built around your privacy.</p>
          <div className="mt-9 flex justify-center gap-3"><Link to="/register"><Button className="px-8">Create your space</Button></Link><Link to="/login"><Button variant="soft">I have an account</Button></Link></div>
        </section>
        <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-16 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-3xl border border-blush bg-white/70 p-6 shadow-soft">
              <f.icon className="text-rose" strokeWidth={1.5} />
              <h2 className="mt-4 font-display text-xl">{f.title}</h2>
              <p className="mt-2 text-sm text-charcoal/70">{f.text}</p>
            </div>
          ))}
        </section>
      </main>
      <footer className="border-t border-blush px-5 py-8 text-center text-xs text-charcoal/60">
        <p className="mx-auto max-w-2xl">{MEDICAL_DISCLAIMER}</p>
      </footer>
    </div>
  )
}

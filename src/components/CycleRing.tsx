import { motion } from 'framer-motion'
import { PHASE_COLORS } from '../content/labels'
import type { Phase } from '../engine/cycle'

interface Props { cycleLength: number; periodLength: number; ovulationDay: number; cycleDay: number; phase: Phase }

const R = 90, C = 2 * Math.PI * R

/** Four-phase ring. Segment sizes come from the user's own estimated cycle, not a fixed 28-day template. */
export default function CycleRing({ cycleLength, periodLength, ovulationDay, cycleDay, phase }: Props) {
  const L = Math.max(cycleLength, cycleDay, 15)
  const ovStart = Math.max(periodLength, ovulationDay - 1)
  const segs: { p: Phase; from: number; to: number }[] = [
    { p: 'menstrual', from: 0, to: periodLength },
    { p: 'follicular', from: periodLength, to: ovStart - 1 + 0 },
    { p: 'ovulation', from: ovStart - 1, to: Math.min(ovulationDay + 1, L) },
    { p: 'luteal', from: Math.min(ovulationDay + 1, L), to: L },
  ]
  const GAP = 0.6
  const angle = ((Math.min(cycleDay, L) - 0.5) / L) * 2 * Math.PI - Math.PI / 2
  return (
    <svg viewBox="0 0 220 220" role="img" className="mx-auto w-full max-w-[300px]"
      aria-label={`Cycle day ${cycleDay}, estimated ${phase} phase`}>
      <g transform="rotate(-90 110 110)">
        {segs.filter((s) => s.to > s.from).map((s) => {
          const len = ((s.to - s.from) / L) * C
          const active = s.p === phase
          return (
            <motion.circle key={s.p} cx="110" cy="110" r={R} fill="none" stroke={PHASE_COLORS[s.p]}
              strokeWidth={active ? 20 : 12} strokeLinecap="butt"
              strokeDasharray={`${Math.max(len - GAP, 1)} ${C}`} strokeDashoffset={-(s.from / L) * C}
              initial={{ opacity: 0 }} animate={{ opacity: active ? 1 : 0.55 }} transition={{ duration: 0.9 }} />
          )
        })}
      </g>
      <motion.circle cx={110 + R * Math.cos(angle)} cy={110 + R * Math.sin(angle)} r="9" fill="var(--surface)" stroke="var(--text)" strokeWidth="2.5"
        initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7 }} />
      <text x="110" y="100" textAnchor="middle" className="fill-charcoal/70" fontSize="11">Cycle day</text>
      <text x="110" y="132" textAnchor="middle" fontSize="38" className="fill-charcoal" style={{ fontFamily: 'Playfair Display, serif' }}>{cycleDay}</text>
      <text x="110" y="150" textAnchor="middle" className="fill-charcoal/70" fontSize="10">estimated</text>
    </svg>
  )
}

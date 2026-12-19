import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, CalendarDays, Droplet, Heart, Smile } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useCycleState } from '../hooks'
import CycleRing from '../components/CycleRing'
import { Card, Chip, Empty, Notice } from '../components/ui'
import { averagePeriodLength, type Phase } from '../engine/cycle'
import { diffDays, formatDate } from '../engine/dates'
import { PHASE_COLORS, PHASE_INFO, WELLNESS_MESSAGES } from '../content/labels'

const ORDER: Phase[] = ['menstrual', 'follicular', 'ovulation', 'luteal']
const ACTIONS = [
  { to: '/app/history?new=1', label: 'Log period', icon: Droplet },
  { to: '/app/symptoms', label: 'Track symptoms', icon: Heart },
  { to: '/app/mood', label: 'Log mood', icon: Smile },
  { to: '/app/calendar', label: 'View calendar', icon: CalendarDays },
  { to: '/app/analytics', label: 'Cycle insights', icon: BarChart3 },
]

export default function Dashboard() {
  const { profile, prefs, periods, defaults } = useData()
  const { today, info, pred } = useCycleState()
  const nav = useNavigate()
  const periodLen = averagePeriodLength(periods, defaults.periodLength)
  const dayOfYear = diffDays(today, `${today.slice(0, 4)}-01-01`)
  const pool = [...(info ? WELLNESS_MESSAGES[info.phase] : []), ...WELLNESS_MESSAGES.general]
  const message = pool[dayOfYear % pool.length]
  const range = pred && pred.uncertaintyDays > 0
    ? `${formatDate(pred.nextPeriodRange[0])} – ${formatDate(pred.nextPeriodRange[1])}` : ''

  return (
    <div>
      <header className="mb-6">
        <p className="text-sm text-charcoal/60">{profile?.preferredName}</p>
        <h1 className="font-display text-4xl md:text-5xl">{prefs.greeting}</h1>
        <p className="mt-1 text-charcoal/60">Your body, your rhythm, your journey.</p>
      </header>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {ACTIONS.map((a, i) => (
          <Link key={a.to} to={a.to} className={`${i === ACTIONS.length - 1 ? 'col-span-2 sm:col-span-1 ' : ''}flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border border-line bg-surface/80 p-3 text-center text-sm shadow-soft transition hover:bg-blush/60`}>
            <a.icon className="text-primary" size={22} strokeWidth={1.6} />{a.label}
          </Link>
        ))}
      </div>

      {!info || !pred ? (
        <Empty title="Let’s begin your first cycle" text="Log the first day of your most recent period and Luna will start estimating from there. Every date will be labelled as an estimate."
          action={<button onClick={() => nav('/app/history?new=1')} className="min-h-11 rounded-full bg-primary px-6 text-sm font-medium text-primary-fg">Log a period</button>} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <h2 className="font-display text-2xl">Today’s cycle overview</h2>
            <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
              <CycleRing cycleLength={pred.expectedCycleLength} periodLength={periodLen}
                ovulationDay={pred.expectedCycleLength - 14 + 1} cycleDay={info.cycleDay} phase={info.phase} />
              <dl className="space-y-3 text-sm">
                <div><dt className="text-charcoal/60">Estimated phase</dt><dd className="flex items-center gap-2 font-display text-xl"><i className="inline-block h-3 w-3 rounded-full" style={{ background: PHASE_COLORS[info.phase] }} />{PHASE_INFO[info.phase].name}</dd></div>
                <div><dt className="text-charcoal/60">Estimated next period</dt>
                  <dd className="font-medium">{info.isLate ? 'Later than estimated, which can happen' : `${formatDate(pred.nextPeriodStart)} (in ${info.daysUntilNextPeriod} days)`}</dd>
                  {range && !info.isLate && <dd className="text-xs text-charcoal/60">likely between {range}</dd>}</div>
                <div><dt className="text-charcoal/60">Estimated ovulation</dt><dd className="font-medium">around {formatDate(pred.ovulation)}</dd></div>
                <div><dt className="text-charcoal/60">Estimated fertile window</dt><dd className="font-medium">{formatDate(pred.fertileWindow[0])} – {formatDate(pred.fertileWindow[1])}</dd></div>
              </dl>
            </div>
            <div className="mt-5 flex flex-wrap gap-2" aria-label="Phase legend">
              {ORDER.map((p) => <Chip key={p} active={p === info.phase}><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: PHASE_COLORS[p] }} />{PHASE_INFO[p].name.replace(' (estimated)', '')}</Chip>)}
            </div>
            <p className="mt-4 text-sm text-charcoal/75">{PHASE_INFO[info.phase].blurb}</p>
            <div className="mt-4">
              <Notice tone="warn">
                {pred.usedDefaults ? 'Luna is still using your starting values, so these dates are rough. ' : `Based on ${pred.basedOnCycles} recorded cycles (${pred.confidence} confidence). `}
                Dates are estimates; calendar predictions can’t confirm ovulation or prevent pregnancy.
              </Notice>
            </div>
          </Card>
          <div className="space-y-5 lg:col-span-2">
            <Card className="bg-gradient-to-br from-blush to-white">
              <h2 className="font-display text-xl">Today’s note</h2>
              <p className="mt-3 text-lg leading-relaxed text-charcoal/85">{message}</p>
              <p className="mt-3 text-xs text-charcoal/55">Everyone experiences their cycle differently.</p>
            </Card>
            <Card>
              <h2 className="font-display text-xl">How did today feel?</h2>
              <p className="mt-1 text-sm text-charcoal/65">A quick check-in helps Luna understand your patterns.</p>
              <div className="mt-4 flex gap-2"><Link to="/app/symptoms" className="flex-1 rounded-full bg-blush py-2.5 text-center text-sm">Symptoms</Link><Link to="/app/mood" className="flex-1 rounded-full bg-blush py-2.5 text-center text-sm">Mood</Link></div>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

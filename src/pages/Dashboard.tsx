import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, Droplet, Heart, NotebookPen, Smile } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useCycleState } from '../hooks'
import CycleRing from '../components/CycleRing'
import { Badge, Card, Chip, Empty, Notice } from '../components/ui'
import { averagePeriodLength, confidenceReasons, cycleStats, sortPeriods, type ConfidenceReason, type Phase } from '../engine/cycle'
import { diffDays, formatDate } from '../engine/dates'
import { labelOf, PHASE_COLORS, PHASE_INFO, WELLNESS_MESSAGES } from '../content/labels'

const ORDER: Phase[] = ['menstrual', 'follicular', 'ovulation', 'luteal']
const ACTIONS = [
  { to: '/app/history?new=1', label: 'Log period', icon: Droplet },
  { to: '/app/symptoms', label: 'Track symptoms', icon: Heart },
  { to: '/app/mood', label: 'Log mood', icon: Smile },
  { to: '/app/symptoms', label: 'Journal entry', icon: NotebookPen },
  { to: '/app/calendar', label: 'View calendar', icon: CalendarDays },
]

const REASON_TEXT: Record<ConfidenceReason, string> = {
  'using-defaults': 'Luna has fewer than two completed cycles, so it is using the values you gave at the start.',
  'few-cycles': 'Only a few completed cycles are recorded so far, so the range is wide.',
  'variable-cycles': 'Your recorded cycle lengths vary quite a bit, so the range is wide.',
  'recent-outlier': 'Your latest cycle was very different from the others. Luna uses the median, so one outlier moves it only a little.',
  'enough-consistent': 'Several recorded cycles are fairly consistent, so the range is narrower.',
}
const CONF_LABEL = { low: 'Limited data', moderate: 'Moderate data', good: 'More consistent data' } as const
const RECENT_DAYS = 7

export default function Dashboard() {
  const { profile, prefs, periods, defaults, logs } = useData()
  const { today, info, pred } = useCycleState()
  const nav = useNavigate()
  const periodLen = averagePeriodLength(periods, defaults.periodLength)
  const dayOfYear = diffDays(today, `${today.slice(0, 4)}-01-01`)
  const pool = [...(info ? WELLNESS_MESSAGES[info.phase] : []), ...WELLNESS_MESSAGES.general]
  const message = pool[dayOfYear % pool.length]
  const range = pred && pred.uncertaintyDays > 0
    ? `${formatDate(pred.nextPeriodRange[0])} – ${formatDate(pred.nextPeriodRange[1])}` : ''

  const recent = Object.values(logs).filter((l) => diffDays(today, l.date) >= 0 && diffDays(today, l.date) < RECENT_DAYS)
    .sort((a, b) => b.date.localeCompare(a.date))
  const count = (key: 'symptoms' | 'moods') => {
    const m = new Map<string, number>()
    recent.forEach((l) => l[key].forEach((x) => m.set(x, (m.get(x) ?? 0) + 1)))
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }
  const topSymptoms = count('symptoms'), topMoods = count('moods')
  const activity = recent.filter((l) => l.activity)
  const lastPeriods = sortPeriods(periods).slice(-3).reverse()
  const stats = cycleStats(periods)
  const reasons = confidenceReasons(periods)
  const loggedToday = !!logs[today]

  return (
    <div>
      <header className="mb-5">
        <p className="text-sm text-charcoal/70">{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h1 className="text-2xl md:text-3xl">{prefs.greeting}{profile?.preferredName ? `, ${profile.preferredName}` : ''}</h1>
        {info && (
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-charcoal/70">
            Cycle day {info.cycleDay} <span aria-hidden>·</span> {PHASE_INFO[info.phase].name}
            <Badge tone="estimate">Phase is an estimate</Badge>
          </p>
        )}
      </header>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ACTIONS.map((a) => (
          <Link key={a.to} to={a.to} className="flex min-h-16 items-center gap-3 rounded-lg border border-line bg-surface p-3 text-sm shadow-soft transition hover:bg-blush">
            <a.icon className="shrink-0 text-primary" size={20} strokeWidth={1.7} aria-hidden />{a.label}
          </Link>
        ))}
      </div>

      {!info || !pred ? (
        <Empty title="Let’s begin your first cycle" text="Log the first day of your most recent period and Luna will start estimating from there. If you don’t remember the date, you can still log symptoms and mood, and add the period later."
          action={<button onClick={() => nav('/app/history?new=1')} className="min-h-11 rounded-lg bg-primary px-6 text-sm font-medium text-primary-fg">Log a period</button>} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg">Cycle overview</h2>
              <Badge tone="info">{CONF_LABEL[pred.confidence]}</Badge>
            </div>
            <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
              <CycleRing cycleLength={pred.expectedCycleLength} periodLength={periodLen}
                ovulationDay={pred.expectedCycleLength - 14 + 1} cycleDay={info.cycleDay} phase={info.phase} />
              <dl className="space-y-3 text-sm">
                <div><dt className="text-charcoal/70">Next period <Badge tone="estimate">Predicted</Badge></dt>
                  <dd className="mt-1 font-medium">{info.isLate ? 'Later than estimated, which can happen' : `${formatDate(pred.nextPeriodStart)} (in ${info.daysUntilNextPeriod} days)`}</dd>
                  {range && !info.isLate && <dd className="text-xs text-charcoal/70">likely between {range}</dd>}</div>
                {!prefs.hideFertility && <>
                  <div><dt className="text-charcoal/70">Ovulation <Badge tone="estimate">Predicted</Badge></dt><dd className="mt-1 font-medium">around {formatDate(pred.ovulation)}</dd></div>
                  <div><dt className="text-charcoal/70">Fertile window <Badge tone="estimate">Predicted</Badge></dt><dd className="mt-1 font-medium">{formatDate(pred.fertileWindow[0])} – {formatDate(pred.fertileWindow[1])}</dd></div>
                </>}
                <div><dt className="text-charcoal/70">Last period start <Badge tone="recorded">Recorded</Badge></dt><dd className="mt-1 font-medium">{formatDate(lastPeriods[0].startDate)}</dd></div>
              </dl>
            </div>
            <div className="mt-5 flex flex-wrap gap-2" aria-label="Phase legend">
              {ORDER.map((p) => <Chip key={p} active={p === info.phase}><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: PHASE_COLORS[p] }} />{PHASE_INFO[p].name.replace(' (estimated)', '')}</Chip>)}
            </div>
            <p className="mt-4 text-sm text-charcoal/80">{PHASE_INFO[info.phase].blurb}</p>
            <div className="mt-4 space-y-2">
              <Notice tone="warn">
                {pred.usedDefaults ? 'Predictions are rough for now. ' : `Based on ${pred.basedOnCycles} recorded cycles. `}
                Dates are estimates; calendar predictions can’t confirm ovulation or prevent pregnancy.
              </Notice>
              <details className="text-sm text-charcoal/80">
                <summary className="min-h-8 cursor-pointer py-1">Why is Luna {pred.confidence === 'good' ? 'more' : 'less'} certain?</summary>
                <ul className="mt-1 list-disc space-y-1 pl-5">{reasons.map((r) => <li key={r}>{REASON_TEXT[r]}</li>)}</ul>
              </details>
            </div>
          </Card>

          <div className="space-y-5 lg:col-span-2">
            <Card>
              <h2 className="text-lg">Last {RECENT_DAYS} days</h2>
              {recent.length === 0 ? (
                <p className="mt-2 text-sm text-charcoal/70">No recent logs yet. A quick check-in helps Luna show patterns that are really yours.</p>
              ) : (
                <div className="mt-3 space-y-3 text-sm">
                  <p className="text-xs text-charcoal/70">{recent.length} of {RECENT_DAYS} days logged <Badge tone="recorded">Recorded</Badge></p>
                  <div><p className="text-charcoal/70">Symptoms</p><p>{topSymptoms.length ? topSymptoms.map(([k, n]) => `${labelOf(k)} (${n})`).join(', ') : 'None logged'}</p></div>
                  <div><p className="text-charcoal/70">Mood</p><p>{topMoods.length ? topMoods.map(([k, n]) => `${labelOf(k)} (${n})`).join(', ') : 'None logged'}</p></div>
                  <div><p className="text-charcoal/70">Activity</p><p>{activity.length ? `${activity.length} ${activity.length === 1 ? 'day' : 'days'} with activity logged` : 'None logged'}</p></div>
                </div>
              )}
              {!loggedToday && <Link to="/app/symptoms" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-blush px-4 text-sm">Log today</Link>}
            </Card>
            <Card>
              <h2 className="text-lg">History</h2>
              <p className="mt-1 text-sm text-charcoal/70">
                {stats.count ? `Average ${stats.mean!.toFixed(1)} days across ${stats.count} recorded ${stats.count === 1 ? 'cycle' : 'cycles'} (shortest ${stats.min}, longest ${stats.max}).` : 'Cycle length appears after two periods are recorded.'}
              </p>
              <ul className="mt-2 space-y-1 text-sm">{lastPeriods.map((p) => <li key={p.startDate}>{formatDate(p.startDate)}{p.endDate ? ` – ${formatDate(p.endDate)}` : ''}</li>)}</ul>
              <Link to="/app/history" className="mt-3 inline-block text-sm text-primary underline underline-offset-2">All periods</Link>
            </Card>
            <Card className="bg-blush">
              <h2 className="text-lg">Today’s note</h2>
              <p className="mt-2 leading-relaxed">{message}</p>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

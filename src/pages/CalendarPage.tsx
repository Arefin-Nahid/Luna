import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { newId, saveCycle } from '../data/repo'
import { PERIOD_ISSUE_TEXT, validatePeriod } from '../engine/validate'
import { useToday } from '../hooks'
import LogEditor from '../components/LogEditor'
import { Button, Card, Modal, Notice, PageHeader } from '../components/ui'
import { addDays, formatDate } from '../engine/dates'
import { averagePeriodLength, projectCycles, sortPeriods } from '../engine/cycle'

const pad = (n: number) => String(n).padStart(2, '0')
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CalendarPage() {
  const { user } = useAuth()
  const { cycles, logs, periods, defaults } = useData()
  const today = useToday()
  const [ym, setYm] = useState({ y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 })
  const [sel, setSel] = useState<string | null>(null)
  const [msg, setMsg] = useState('')

  const avgLen = averagePeriodLength(periods, defaults.periodLength)
  const proj = useMemo(() => projectCycles(periods, defaults, 6), [periods, defaults])

  const loggedPeriod = (d: string) =>
    cycles.some((c) => {
      const end = c.endDate ?? addDays(c.startDate, avgLen - 1)
      const lim = c.endDate ? end : end < today ? end : today
      return d >= c.startDate && d <= lim
    }) || !!logs[d]?.flow
  const info = (d: string) => {
    const p = proj.find((x) => d >= x.periodStart && d <= x.periodEnd)
    const fut = d > today
    return {
      period: loggedPeriod(d),
      spotting: !!logs[d]?.spotting,
      predicted: fut && !!p && !loggedPeriod(d),
      fertile: d >= today && proj.some((x) => d >= x.fertileWindow[0] && d <= x.fertileWindow[1]),
      ovulation: d >= today && proj.some((x) => x.ovulation === d),
      log: logs[d],
    }
  }

  const lead = new Date(ym.y, ym.m, 1).getDay()
  const days = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${ym.y}-${pad(ym.m + 1)}-${pad(i + 1)}`)]
  const go = (n: number) => setYm(({ y, m }) => { const t = new Date(y, m + n, 1); return { y: t.getFullYear(), m: t.getMonth() } })

  const startHere = async (d: string) => {
    if (!user) return
    const issue = validatePeriod({ startDate: d }, cycles, undefined, today)
    if (issue) return setMsg(PERIOD_ISSUE_TEXT[issue])
    await saveCycle(user.uid, { id: newId(user.uid, 'cycles'), startDate: d })
    setMsg('Period start recorded.')
  }
  const endHere = async (d: string) => {
    if (!user) return
    const c = sortPeriods(periods).filter((p) => p.startDate <= d).pop()
    const full = cycles.find((x) => x.id === c?.id)
    if (!full) return setMsg('Record a period start before this day first.')
    const issue = validatePeriod({ startDate: full.startDate, endDate: d }, cycles, full.id, today)
    if (issue) return setMsg(PERIOD_ISSUE_TEXT[issue])
    await saveCycle(user.uid, { ...full, endDate: d })
    setMsg('Period end recorded.')
  }

  const s = sel ? info(sel) : null
  return (
    <div>
      <PageHeader title="Calendar" subtitle="Recorded days are solid. Estimates are lighter and always labelled." />
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <Button variant="ghost" aria-label="Previous month" onClick={() => go(-1)}><ChevronLeft /></Button>
          <div className="text-center"><h2 className="font-display text-2xl">{new Date(ym.y, ym.m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
            <button className="text-xs text-primary underline" onClick={() => setYm({ y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 })}>Today</button></div>
          <Button variant="ghost" aria-label="Next month" onClick={() => go(1)}><ChevronRight /></Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-charcoal/55">{DOW.map((d) => <div key={d} className="py-1">{d}</div>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />
            const x = info(d)
            const cls = x.period ? 'bg-period text-on-period font-medium' : x.spotting ? 'bg-period/35' : x.predicted ? 'border-2 border-dashed border-period bg-period/10' : x.fertile ? 'bg-[var(--ph-ovulation)]/15' : 'bg-surface'
            return (
              <button key={d} onClick={() => { setSel(d); setMsg('') }}
                aria-label={`${formatDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}${x.period ? ', period' : ''}${x.predicted ? ', estimated period' : ''}${x.fertile ? ', estimated fertile window' : ''}${x.ovulation ? ', estimated ovulation' : ''}`}
                className={`relative flex aspect-square md:aspect-[5/4] flex-col items-center justify-center rounded-xl text-sm transition hover:ring-2 hover:ring-lavender focus-visible:outline-2 focus-visible:outline-lavender ${cls} ${d === today ? 'ring-2 ring-charcoal' : ''}`}>
                {d.slice(8).replace(/^0/, '')}
                {x.ovulation && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-lavender ring-2 ring-white" />}
                <span className="absolute bottom-1 flex gap-0.5">
                  {x.log && x.log.symptoms.length > 0 && <i className="h-1.5 w-1.5 rounded-full bg-charcoal/60" />}
                  {x.log && x.log.moods.length > 0 && <i className="h-1.5 w-1.5 rounded-full bg-sage" />}
                  {x.log?.notes && <i className="h-1.5 w-1.5 rounded-full bg-champagne ring-1 ring-charcoal/30" />}
                </span>
              </button>
            )
          })}
        </div>
        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-charcoal/75" aria-label="Legend">
          <li className="flex items-center gap-2"><i className="h-4 w-4 rounded bg-primary" />Period (logged)</li>
          <li className="flex items-center gap-2"><i className="h-4 w-4 rounded border-2 border-dashed border-primary bg-blush/60" />Estimated period</li>
          <li className="flex items-center gap-2"><i className="h-4 w-4 rounded bg-lavender/25" />Estimated fertile window</li>
          <li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-lavender" />Estimated ovulation</li>
          <li className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-charcoal/60" />Symptoms</li>
          <li className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-sage" />Mood</li>
          <li className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-champagne ring-1 ring-charcoal/30" />Note</li>
        </ul>
        <p className="mt-3 text-xs text-charcoal/60">Estimated dates are not guarantees, and no day is marked “safe” or “unsafe”. Pregnancy can occur on any day without contraception.</p>
      </Card>

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? formatDate(sel, { weekday: 'long', day: 'numeric', month: 'long' }) : ''}>
        {sel && s && (
          <div className="space-y-4">
            {s.predicted && <Notice>An estimated period day.</Notice>}
            {s.fertile && <Notice>Within the estimated fertile window (an estimate only).</Notice>}
            {s.ovulation && <Notice>Estimated ovulation, which a calendar can’t confirm.</Notice>}
            {msg && <Notice tone="warn">{msg}</Notice>}
            {sel > today ? <p className="text-sm text-charcoal/65">You can log this day once it arrives.</p> : (
              <>
                <div className="flex flex-wrap gap-2">
                  <Button variant="soft" onClick={() => startHere(sel)}>Period started today</Button>
                  <Button variant="soft" onClick={() => endHere(sel)}>Period ended today</Button>
                </div>
                <LogEditor date={sel} sections={['period', 'symptoms', 'mood', 'wellness', 'notes']} onSaved={() => setSel(null)} />
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

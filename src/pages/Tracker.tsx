import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../context/DataContext'
import { useToday } from '../hooks'
import LogEditor from '../components/LogEditor'
import { Card, Field, inputCls, Notice, PageHeader } from '../components/ui'
import { labelOf } from '../content/labels'
import { preperiodInsights } from '../engine/insights'
import { addDays, formatDate } from '../engine/dates'

function Tracker({ kind }: { kind: 'symptoms' | 'moods' }) {
  const { logs, periods } = useData()
  const today = useToday()
  const [date, setDate] = useState(today)
  const isSym = kind === 'symptoms'

  const freq = useMemo(() => {
    const from = addDays(today, -89)
    const m = new Map<string, number>()
    let days = 0
    Object.values(logs).forEach((l) => {
      if (l.date < from) return
      days++
      l[kind].forEach((s) => m.set(s, (m.get(s) ?? 0) + 1))
    })
    return { days, rows: [...m.entries()].sort((a, b) => b[1] - a[1]) }
  }, [logs, kind, today])

  const insights = useMemo(
    () => preperiodInsights(periods, logs).filter((i) => i.kind === (isSym ? 'symptom' : 'mood')),
    [periods, logs, isSym])
  const recent = Object.values(logs).filter((l) => l[kind].length).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10)

  return (
    <div>
      <PageHeader title={isSym ? 'Symptom tracker' : 'Mood tracker'}
        subtitle={isSym ? 'Notice patterns in how your body feels, without judgement.' : 'A gentle check-in with how you feel.'} />
      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <Field label="Day"><input type="date" className={`${inputCls} max-w-[12rem]`} max={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
          <div className="mt-5"><LogEditor date={date} sections={isSym ? ['symptoms', 'notes'] : ['mood', 'wellness']} /></div>
        </Card>
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <h2 className="font-display text-xl">Patterns</h2>
            {insights.length ? (
              <ul className="mt-3 space-y-2 text-sm">{insights.map((i) => <li key={i.id} className="rounded-xl bg-lavender/20 p-3">
                <strong>{labelOf(i.id)}</strong> was logged in the 5 days before {i.supporting} of your last {i.total} periods.</li>)}</ul>
            ) : <p className="mt-2 text-sm text-charcoal/65">Luna only shares a pattern once your logs clearly support it, which takes at least three periods with logs around them. Keep logging, and don’t worry about gaps.</p>}
            <p className="mt-3 text-xs text-charcoal/55">These describe what you logged. They are not a diagnosis. If something worries you, <Link to="/app/learn" className="underline">see when to seek advice</Link>.</p>
          </Card>
          <Card>
            <h2 className="font-display text-xl">Last 90 days</h2>
            {freq.rows.length ? (
              <ul className="mt-3 space-y-2 text-sm">{freq.rows.slice(0, 6).map(([k, n]) => (
                <li key={k}><div className="flex justify-between"><span>{labelOf(k)}</span><span className="text-charcoal/60">{n} of {freq.days} logged days</span></div>
                  <div className="mt-1 h-2 rounded-full bg-blush"><div className="h-2 rounded-full bg-primary" style={{ width: `${(n / freq.days) * 100}%` }} /></div></li>))}</ul>
            ) : <p className="mt-2 text-sm text-charcoal/65">Nothing logged yet.</p>}
          </Card>
          {recent.length > 0 && <Card><h2 className="font-display text-xl">Recent entries</h2>
            <ul className="mt-3 space-y-2 text-sm">{recent.map((l) => <li key={l.date}><button className="text-left hover:underline" onClick={() => setDate(l.date)}><span className="text-charcoal/60">{formatDate(l.date)}:</span> {l[kind].map(labelOf).join(', ')}</button></li>)}</ul></Card>}
        </div>
      </div>
      <div className="mt-5"><Notice>Luna doesn’t diagnose PMS, PMDD, or any condition. If symptoms disrupt your life, a healthcare professional can help.</Notice></div>
    </div>
  )
}
export const SymptomsPage = () => <Tracker kind="symptoms" />
export const MoodPage = () => <Tracker kind="moods" />

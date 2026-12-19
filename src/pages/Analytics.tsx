import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToday } from '../hooks'
import { Button, Card, Empty, PageHeader } from '../components/ui'
import { cycleStats, periodDurations, sortPeriods } from '../engine/cycle'
import { addDays, diffDays, formatDate } from '../engine/dates'
import { labelOf } from '../content/labels'

const ROSE = '#D98C9A', LAV = '#B8A6D9', SAGE = '#A9BFA8', CHAR = '#38323A'

const Tag = ({ children, tone }: { children: string; tone: 'rec' | 'est' }) => (
  <span className={`rounded-full px-3 py-1 text-xs ${tone === 'rec' ? 'bg-sage/40' : 'bg-champagne/70'}`}>{children}</span>
)

export default function Analytics() {
  const { periods, logs, profile } = useData()
  const today = useToday()
  const stats = cycleStats(periods)
  const dur = periodDurations(periods)
  const asc = sortPeriods(periods)

  const cycleRows = useMemo(() => asc.slice(1).map((p, i) => ({ name: formatDate(asc[i].startDate), length: diffDays(p.startDate, asc[i].startDate) })).filter((r) => r.length <= 90).slice(-12), [asc])
  const durRows = useMemo(() => asc.filter((p) => p.endDate).map((p) => ({ name: formatDate(p.startDate), days: diffDays(p.endDate!, p.startDate) + 1 })).slice(-12), [asc])
  const from = addDays(today, -89)
  const freq = (k: 'symptoms' | 'moods') => {
    const m = new Map<string, number>()
    Object.values(logs).forEach((l) => l.date >= from && l[k].forEach((s) => m.set(s, (m.get(s) ?? 0) + 1)))
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, n]) => ({ name: labelOf(id), n }))
  }
  const sym = freq('symptoms'), mood = freq('moods')
  const wellness = Object.values(logs).filter((l) => l.date >= addDays(today, -29) && (l.sleep || l.energy)).sort((a, b) => a.date.localeCompare(b.date))
    .map((l) => ({ name: formatDate(l.date), sleep: l.sleep, energy: l.energy }))
  const periodDays = Object.values(logs).filter((l) => l.flow).length

  if (!periods.length) return <div><PageHeader title="Wellness analytics" /><Empty title="Nothing to chart yet" text="Log a few periods and check-ins and your charts will appear here." /></div>

  return (
    <div>
      <PageHeader title="Wellness analytics" subtitle="Your recorded history, clearly separate from estimates."
        action={<Button variant="soft" onClick={() => window.print()} className="print:hidden"><Printer size={17} />Save as PDF</Button>} />
      <p className="mb-4 hidden text-sm print:block">Luna report for {profile?.preferredName} · generated {formatDate(today, { day: 'numeric', month: 'long', year: 'numeric' })}. Educational estimates only, not medical advice.</p>

      <div className="mb-3 flex items-center gap-2"><h2 className="font-display text-2xl">Recorded history</h2><Tag tone="rec">Recorded</Tag></div>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[['Average cycle', stats.mean ? `${stats.mean.toFixed(1)} d` : '—'], ['Cycle range', stats.min ? `${stats.min}–${stats.max} d` : '—'],
          ['Variation (SD)', stats.sd !== null && stats.count > 1 ? `${stats.sd.toFixed(1)} d` : '—'], ['Average period', dur.length ? `${(dur.reduce((a, b) => a + b, 0) / dur.length).toFixed(1)} d` : '—']]
          .map(([t, v]) => <Card key={t} className="!p-4"><p className="text-xs text-charcoal/60">{t}</p><p className="font-display text-2xl">{v}</p></Card>)}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card><h3 className="font-display text-xl">Cycle length comparison</h3>
          {cycleRows.length ? <div className="mt-3 h-56" role="img" aria-label="Bar chart of recorded cycle lengths"><ResponsiveContainer><BarChart data={cycleRows}><CartesianGrid strokeDasharray="3 3" stroke="#F7E7EA" /><XAxis dataKey="name" fontSize={11} /><YAxis fontSize={11} domain={[0, 'dataMax + 5']} /><Tooltip formatter={(v) => [`${v} days`, 'Cycle length']} />
            {stats.mean && <ReferenceLine y={stats.mean} stroke={CHAR} strokeDasharray="4 4" label={{ value: 'avg', fontSize: 10 }} />}<Bar dataKey="length" fill={ROSE} radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>
            : <p className="mt-3 text-sm text-charcoal/65">Needs two logged periods.</p>}</Card>
        <Card><h3 className="font-display text-xl">Period duration</h3>
          {durRows.length ? <div className="mt-3 h-56" role="img" aria-label="Bar chart of period durations"><ResponsiveContainer><BarChart data={durRows}><CartesianGrid strokeDasharray="3 3" stroke="#F7E7EA" /><XAxis dataKey="name" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip formatter={(v) => [`${v} days`, 'Duration']} /><Bar dataKey="days" fill={LAV} radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>
            : <p className="mt-3 text-sm text-charcoal/65">Add end dates to your periods to see durations.</p>}</Card>
        <Card><h3 className="font-display text-xl">Symptom frequency <span className="text-xs font-normal text-charcoal/55">(last 90 days)</span></h3>
          {sym.length ? <div className="mt-3 h-56" role="img" aria-label="Bar chart of symptom frequency"><ResponsiveContainer><BarChart data={sym} layout="vertical" margin={{ left: 30 }}><XAxis type="number" fontSize={11} allowDecimals={false} /><YAxis type="category" dataKey="name" fontSize={11} width={95} /><Tooltip formatter={(v) => [`${v} days`, 'Logged']} /><Bar dataKey="n" fill={ROSE} radius={[0, 8, 8, 0]} /></BarChart></ResponsiveContainer></div>
            : <p className="mt-3 text-sm text-charcoal/65">No symptoms logged yet.</p>}</Card>
        <Card><h3 className="font-display text-xl">Mood patterns <span className="text-xs font-normal text-charcoal/55">(last 90 days)</span></h3>
          {mood.length ? <div className="mt-3 h-56" role="img" aria-label="Bar chart of mood frequency"><ResponsiveContainer><BarChart data={mood} layout="vertical" margin={{ left: 30 }}><XAxis type="number" fontSize={11} allowDecimals={false} /><YAxis type="category" dataKey="name" fontSize={11} width={95} /><Tooltip formatter={(v) => [`${v} days`, 'Logged']} /><Bar dataKey="n" fill={SAGE} radius={[0, 8, 8, 0]} /></BarChart></ResponsiveContainer></div>
            : <p className="mt-3 text-sm text-charcoal/65">No moods logged yet.</p>}</Card>
        <Card className="md:col-span-2"><h3 className="font-display text-xl">Sleep &amp; energy <span className="text-xs font-normal text-charcoal/55">(last 30 days, 1–5)</span></h3>
          {wellness.length > 1 ? <div className="mt-3 h-56" role="img" aria-label="Line chart of sleep and energy"><ResponsiveContainer><LineChart data={wellness}><CartesianGrid strokeDasharray="3 3" stroke="#F7E7EA" /><XAxis dataKey="name" fontSize={11} /><YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} fontSize={11} /><Tooltip /><Line dataKey="sleep" name="Sleep" stroke={LAV} strokeWidth={2.5} dot connectNulls /><Line dataKey="energy" name="Energy" stroke={ROSE} strokeWidth={2.5} dot connectNulls /></LineChart></ResponsiveContainer></div>
            : <p className="mt-3 text-sm text-charcoal/65">Log sleep or energy on a couple of days to see a trend.</p>}</Card>
      </div>
      <p className="mt-3 text-xs text-charcoal/55">{periodDays} bleeding days logged in daily check-ins. Charts show only what you have recorded.</p>

      <div className="mb-3 mt-8 flex items-center gap-2"><h2 className="font-display text-2xl">Looking ahead</h2><Tag tone="est">Estimates</Tag></div>
      <Card><p className="text-sm text-charcoal/75">Predictions for your next period, ovulation and fertile window live on the <Link className="underline" to="/app/fertility">Ovulation page</Link>, where each is shown with a range and a confidence level. They are never mixed into the charts above.</p></Card>
    </div>
  )
}

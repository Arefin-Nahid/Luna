import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { newId, removeCycle, saveCycle } from '../data/repo'
import { useToday } from '../hooks'
import { Button, Card, Chip, Empty, Field, inputCls, Modal, Notice, PageHeader } from '../components/ui'
import { averagePeriodLength, cycleStats, irregularities, periodDurations, sortPeriods, type Flag } from '../engine/cycle'
import { diffDays, formatDate } from '../engine/dates'
import type { Cycle, Flow } from '../types'

const FLOWS: Flow[] = ['light', 'medium', 'heavy']
const flagText = (f: Flag) => ({
  'short-cycle': `A cycle of ${'days' in f ? f.days : ''} days was shorter than the typical 21 to 35 day range.`,
  'long-cycle': `A cycle of ${'days' in f ? f.days : ''} days was longer than the typical range.`,
  variable: `Cycle lengths have varied by ${'spread' in f ? f.spread : ''} days, which is more than usual variation.`,
  'long-period': `A period lasted ${'days' in f ? f.days : ''} days.`,
  'missed-or-gap': `There is a ${'days' in f ? f.days : ''} day gap between two logged periods; one may be missing.`,
}[f.kind])

export default function History() {
  const { user } = useAuth()
  const { cycles, periods } = useData()
  const today = useToday()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState<Partial<Cycle> | null>(null)
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)

  useEffect(() => { if (params.get('new')) { setEditing({ startDate: today }); setParams({}, { replace: true }) } }, [params, setParams, today])

  const sorted = useMemo(() => [...cycles].sort((a, b) => b.startDate.localeCompare(a.startDate)), [cycles])
  const stats = cycleStats(periods)
  const durations = periodDurations(periods)
  const flags = irregularities(periods)
  const asc = sortPeriods(periods)
  const lenFor = (c: Cycle) => { const i = asc.findIndex((p) => p.startDate === c.startDate); return i >= 0 && asc[i + 1] ? diffDays(asc[i + 1].startDate, c.startDate) : null }

  const save = async () => {
    if (!user || !editing?.startDate) return
    const { startDate, endDate } = editing
    if (startDate > today) return setErr('A period can’t start in the future. Estimates for upcoming periods appear automatically.')
    if (endDate && endDate < startDate) return setErr('The end date must be on or after the start date.')
    if (endDate && endDate > today) return setErr('The end date can’t be in the future.')
    if (endDate && diffDays(endDate, startDate) > 13) return setErr('A period can be logged for up to 14 days. Please check the dates.')
    if (cycles.some((c) => c.startDate === startDate && c.id !== editing.id)) return setErr('You already have a period starting on that date.')
    setBusy(true); setErr('')
    try {
      await saveCycle(user.uid, { id: editing.id ?? newId(user.uid, 'cycles'), startDate, endDate: endDate || undefined, flow: editing.flow, spotting: editing.spotting })
      setEditing(null)
    } catch { setErr('We couldn’t save that. Please check your connection and try again.') } finally { setBusy(false) }
  }
  const del = async (c: Cycle) => { if (user && confirm(`Delete the period starting ${formatDate(c.startDate, { day: 'numeric', month: 'long', year: 'numeric' })}?`)) await removeCycle(user.uid, c.id) }

  return (
    <div>
      <PageHeader title="Period history" subtitle="Your body, your rhythm, your journey."
        action={<Button onClick={() => { setErr(''); setEditing({ startDate: today }) }}><Plus size={18} />Log period</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Average cycle', stats.mean ? `${stats.mean.toFixed(1)} days` : '—', stats.count ? `from ${stats.count} recorded` : 'needs 2+ periods'],
          ['Typical range', stats.min ? `${stats.min}–${stats.max} days` : '—', 'shortest to longest'],
          ['Average period', durations.length ? `${averagePeriodLength(periods)} days` : '—', durations.length ? `from ${durations.length} with end dates` : 'add end dates'],
          ['Periods logged', String(cycles.length), 'all recorded by you'],
        ].map(([t, v, s]) => <Card key={t} className="!p-4"><p className="text-xs text-charcoal/60">{t}</p><p className="font-display text-2xl">{v}</p><p className="text-xs text-charcoal/55">{s}</p></Card>)}
      </div>

      {flags.length > 0 && (
        <div className="mb-5"><Notice tone="warn">
          <p className="font-medium">Some things you may want to mention to a healthcare professional</p>
          <ul className="mt-1 list-disc pl-5">{[...new Set(flags.map(flagText))].map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="mt-2 text-xs">These are observations from your logs, not a diagnosis. Variation is common, but a doctor or nurse can help if you’re concerned.</p>
        </Notice></div>
      )}

      {!sorted.length ? <Empty title="No periods logged yet" text="Log the first day of your most recent period to begin." action={<Button onClick={() => setEditing({ startDate: today })}>Log period</Button>} /> : (
        <div className="space-y-3">
          {sorted.map((c) => {
            const len = lenFor(c)
            const dur = c.endDate ? diffDays(c.endDate, c.startDate) + 1 : null
            return (
              <Card key={c.id} className="flex items-center justify-between gap-3 !p-4">
                <div>
                  <p className="font-medium">{formatDate(c.startDate, { day: 'numeric', month: 'long', year: 'numeric' })}{c.endDate ? ` \u2192 ${formatDate(c.endDate)}` : ''}</p>
                  <p className="text-sm text-charcoal/65">{dur ? `${dur} days` : 'End date not recorded'}{c.flow ? ` \u00b7 ${c.flow} flow` : ''}{c.spotting ? ' \u00b7 spotting' : ''}{len ? ` \u00b7 cycle ${len} days` : ''}</p>
                </div>
                <div className="flex shrink-0">
                  <Button variant="ghost" aria-label="Edit period" onClick={() => { setErr(''); setEditing(c) }}><Pencil size={17} /></Button>
                  <Button variant="ghost" aria-label="Delete period" onClick={() => del(c)}><Trash2 size={17} /></Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit period' : 'Log period'}>
        {editing && (
          <div className="space-y-4">
            <Field label="First day"><input type="date" className={inputCls} max={today} value={editing.startDate ?? ''} onChange={(e) => setEditing({ ...editing, startDate: e.target.value })} /></Field>
            <Field label="Last day (optional)" hint="Leave blank if it’s still going."><input type="date" className={inputCls} max={today} min={editing.startDate} value={editing.endDate ?? ''} onChange={(e) => setEditing({ ...editing, endDate: e.target.value || undefined })} /></Field>
            <div><p className="mb-2 text-sm font-medium">Overall flow (optional)</p>
              <div className="flex flex-wrap gap-2">{FLOWS.map((f) => <Chip key={f} active={editing.flow === f} onClick={() => setEditing({ ...editing, flow: editing.flow === f ? undefined : f })}>{f[0].toUpperCase() + f.slice(1)}</Chip>)}
                <Chip active={!!editing.spotting} onClick={() => setEditing({ ...editing, spotting: !editing.spotting })}>Spotting</Chip></div></div>
            {err && <Notice tone="error">{err}</Notice>}
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save} disabled={busy || !editing.startDate}>{busy ? 'Saving…' : 'Save'}</Button></div>
          </div>
        )}
      </Modal>
    </div>
  )
}

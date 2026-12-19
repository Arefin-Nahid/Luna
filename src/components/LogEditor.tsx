import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { removeLog, savePrefs, saveLog } from '../data/repo'
import { Button, Chip, Field, inputCls, Notice } from './ui'
import { MOODS, SYMPTOMS, labelOf } from '../content/labels'
import type { DailyLog, Flow } from '../types'

export type Section = 'period' | 'symptoms' | 'mood' | 'wellness' | 'notes'
const FLOWS: Flow[] = ['light', 'medium', 'heavy']
const toggle = (a: string[], v: string) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v])

function Scale({ value, onChange, label }: { value?: number; onChange: (n: number | undefined) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {[1, 2, 3, 4, 5].map((n) => <Chip key={n} active={value === n} onClick={() => onChange(value === n ? undefined : n)}>{n}</Chip>)}
    </div>
  )
}

/** One editor for any day's log; `sections` limits what is shown. Saves by merging into the day's record. */
export default function LogEditor({ date, sections, onSaved }: { date: string; sections: Section[]; onSaved?: () => void }) {
  const { user } = useAuth()
  const { logs, prefs } = useData()
  const existing = logs[date]
  const [log, setLog] = useState<DailyLog>(existing ?? { date, symptoms: [], moods: [] })
  const [custom, setCustom] = useState('')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [saved, setSaved] = useState(false)
  useEffect(() => { setLog(logs[date] ?? { date, symptoms: [], moods: [] }); setSaved(false) }, [date, logs])
  const has = (s: Section) => sections.includes(s)
  const set = (p: Partial<DailyLog>) => { setLog((l) => ({ ...l, ...p })); setSaved(false) }

  const addCustom = async (kind: 'symptoms' | 'moods') => {
    const v = custom.trim()
    if (!v || !user) return
    if (v.length > 30) return setErr('Custom names can be up to 30 characters.')
    const list = kind === 'symptoms' ? prefs.customSymptoms : prefs.customMoods
    if (!list.includes(v)) {
      await savePrefs(user.uid, { ...prefs, [kind === 'symptoms' ? 'customSymptoms' : 'customMoods']: [...list, v] })
    }
    set({ [kind]: log[kind].includes(v) ? log[kind] : [...log[kind], v] } as Partial<DailyLog>)
    setCustom(''); setErr('')
  }

  const save = async () => {
    if (!user) return
    if ((log.notes?.length ?? 0) > 2000) return setErr('Notes can be up to 2000 characters.')
    setBusy(true); setErr('')
    try { await saveLog(user.uid, log); setSaved(true); onSaved?.() }
    catch { setErr('We couldn\u2019t save that. Please check your connection and try again.') }
    finally { setBusy(false) }
  }
  const clear = async () => { if (user && confirm('Delete everything logged for this day?')) { await removeLog(user.uid, date); onSaved?.() } }

  const symptomList = [...SYMPTOMS.map((s) => s.id), ...prefs.customSymptoms]
  const moodList = [...MOODS.map((s) => s.id), ...prefs.customMoods]

  return (
    <div className="space-y-5">
      {has('period') && (
        <div>
          <p className="mb-2 text-sm font-medium">Bleeding</p>
          <div className="flex flex-wrap gap-2">
            <Chip active={!log.flow && !log.spotting} onClick={() => set({ flow: undefined, spotting: false })}>None</Chip>
            <Chip active={!!log.spotting && !log.flow} onClick={() => set({ spotting: true, flow: undefined })}>Spotting</Chip>
            {FLOWS.map((f) => <Chip key={f} active={log.flow === f} onClick={() => set({ flow: f, spotting: false })}>{f[0].toUpperCase() + f.slice(1)}</Chip>)}
          </div>
        </div>
      )}
      {has('symptoms') && (
        <div>
          <p className="mb-2 text-sm font-medium">Physical symptoms</p>
          <div className="flex flex-wrap gap-2">{symptomList.map((s) => <Chip key={s} active={log.symptoms.includes(s)} onClick={() => set({ symptoms: toggle(log.symptoms, s) })}>{labelOf(s)}</Chip>)}</div>
        </div>
      )}
      {has('mood') && (
        <div>
          <p className="mb-2 text-sm font-medium">How are you feeling?</p>
          <div className="flex flex-wrap gap-2">{moodList.map((s) => <Chip key={s} active={log.moods.includes(s)} onClick={() => set({ moods: toggle(log.moods, s) })}>{labelOf(s)}</Chip>)}</div>
        </div>
      )}
      {(has('symptoms') || has('mood')) && (
        <div className="flex gap-2">
          <input className={inputCls} placeholder={has('mood') && !has('symptoms') ? 'Add your own mood…' : 'Add your own symptom…'} value={custom} maxLength={30}
            onChange={(e) => setCustom(e.target.value)} aria-label="Custom item"
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustom(has('mood') && !has('symptoms') ? 'moods' : 'symptoms'))} />
          <Button type="button" variant="soft" onClick={() => addCustom(has('mood') && !has('symptoms') ? 'moods' : 'symptoms')}>Add</Button>
        </div>
      )}
      {has('wellness') && (
        <div className="space-y-4">
          <Field label="Sleep quality (1 = poor, 5 = great)"><Scale label="Sleep quality" value={log.sleep} onChange={(n) => set({ sleep: n })} /></Field>
          <Field label="Energy level (1 = low, 5 = high)"><Scale label="Energy level" value={log.energy} onChange={(n) => set({ energy: n })} /></Field>
          <Field label="Exercise / activity"><input className={inputCls} maxLength={100} placeholder="e.g. 30 min walk" value={log.activity ?? ''} onChange={(e) => set({ activity: e.target.value })} /></Field>
        </div>
      )}
      {has('notes') && (
        <Field label="Notes" hint="Just for you."><textarea className={`${inputCls} py-3`} rows={3} maxLength={2000} value={log.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} /></Field>
      )}
      {err && <Notice tone="error">{err}</Notice>}
      {saved && <Notice>Saved. Thank you for checking in with yourself.</Notice>}
      <div className="flex items-center justify-between gap-3">
        {existing ? <Button variant="ghost" onClick={clear} aria-label="Delete this day"><Trash2 size={16} />Delete day</Button> : <span />}
        <Button onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
      </div>
    </div>
  )
}

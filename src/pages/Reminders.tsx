import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { newId, removeReminder, saveReminder } from '../data/repo'
import { reminderText } from '../hooks'
import { Button, Card, Field, inputCls, Notice, PageHeader, Toggle } from '../components/ui'
import type { Reminder } from '../types'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
type Builtin = 'period' | 'daily' | 'checkin'
const BUILTIN: { type: Builtin; title: string; desc: string; def: Partial<Reminder> }[] = [
  { type: 'period', title: 'Upcoming period', desc: 'A discreet heads-up before your estimated next period.', def: { time: '09:00', daysBefore: 2 } },
  { type: 'daily', title: 'Daily check-in', desc: 'A nudge to log how you feel.', def: { time: '20:00' } },
  { type: 'checkin', title: 'Weekly wellness check-in', desc: 'A weekly moment for yourself.', def: { time: '10:00', weekday: 0 } },
]

export default function Reminders() {
  const { user } = useAuth()
  const { reminders, prefs } = useData()
  const [perm, setPerm] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'))
  const [text, setText] = useState(''); const [time, setTime] = useState('09:00'); const [err, setErr] = useState('')

  const get = (t: Builtin) => reminders.find((r) => r.id === t)
  const upd = (t: Builtin, patch: Partial<Reminder>) => {
    if (!user) return
    const b = BUILTIN.find((x) => x.type === t)!
    return saveReminder(user.uid, { id: t, type: t, enabled: false, time: '09:00', ...b.def, ...get(t), ...patch } as Reminder)
  }
  const notes = reminders.filter((r) => r.type === 'note')
  const addNote = async () => {
    if (!user) return
    if (!text.trim()) return setErr('Write what you’d like to be reminded of.')
    if (text.length > 120) return setErr('Please keep reminders to 120 characters.')
    await saveReminder(user.uid, { id: newId(user.uid, 'reminders'), type: 'note', enabled: true, time, text: text.trim() })
    setText(''); setErr('')
  }

  return (
    <div>
      <PageHeader title="Reminders" subtitle="Entirely optional, and entirely in your control." />
      <div className="mb-5 space-y-3">
        <Notice>Notifications never mention periods, symptoms or health. They use gentle, discreet wording such as “{reminderText('daily', prefs.language)}”.</Notice>
        <Notice tone="warn">Reminders appear while Luna is open in your browser. Reminders that arrive when the app is closed need push notifications, which aren’t set up yet.</Notice>
        {perm !== 'granted' && perm !== 'unsupported' && <Button variant="soft" onClick={async () => setPerm(await Notification.requestPermission())}>{perm === 'denied' ? 'Notifications are blocked in your browser settings' : 'Allow browser notifications'}</Button>}
      </div>
      <div className="space-y-4">
        {BUILTIN.map((b) => {
          const r = get(b.type)
          return (
            <Card key={b.type}>
              <div className="flex items-start justify-between gap-4"><div><h2 className="font-display text-xl">{b.title}</h2><p className="text-sm text-charcoal/65">{b.desc}</p></div>
                <Toggle label={`${b.title} reminder`} checked={!!r?.enabled} onChange={(v) => upd(b.type, { enabled: v })} /></div>
              {r?.enabled && (
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  <Field label="Time"><input type="time" className={`${inputCls} w-36`} value={r.time} onChange={(e) => e.target.value && upd(b.type, { time: e.target.value })} /></Field>
                  {b.type === 'period' && <Field label="Days before"><select className={`${inputCls} w-28`} value={r.daysBefore ?? 2} onChange={(e) => upd('period', { daysBefore: +e.target.value })}>{[1, 2, 3, 5, 7].map((n) => <option key={n}>{n}</option>)}</select></Field>}
                  {b.type === 'checkin' && <Field label="Day"><select className={`${inputCls} w-40`} value={r.weekday ?? 0} onChange={(e) => upd('checkin', { weekday: +e.target.value })}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Field>}
                </div>)}
            </Card>)
        })}
        <Card>
          <h2 className="font-display text-xl">Personal reminders</h2>
          <p className="text-sm text-charcoal/65">Your own words, shown exactly as you write them. Keep them discreet if others might see your screen.</p>
          <ul className="mt-3 divide-y divide-blush">{notes.map((n) => (
            <li key={n.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span>{n.text} <span className="text-charcoal/55">at {n.time}</span></span>
              <span className="flex items-center gap-2"><Toggle label={`Reminder ${n.text}`} checked={n.enabled} onChange={(v) => user && saveReminder(user.uid, { ...n, enabled: v })} />
                <Button variant="ghost" aria-label="Delete reminder" onClick={() => user && removeReminder(user.uid, n.id)}><Trash2 size={16} /></Button></span></li>))}</ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <input className={`${inputCls} min-w-0 flex-1`} placeholder="e.g. Drink some water" maxLength={120} value={text} onChange={(e) => setText(e.target.value)} aria-label="Reminder text" />
            <input type="time" className={`${inputCls} w-32`} value={time} onChange={(e) => e.target.value && setTime(e.target.value)} aria-label="Time" />
            <Button onClick={addNote}>Add</Button></div>
          {err && <div className="mt-3"><Notice tone="error">{err}</Notice></div>}
        </Card>
      </div>
    </div>
  )
}

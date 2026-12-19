import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Moon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { newId, saveCycle, saveProfile, savePrefs } from '../data/repo'
import { Button, Chip, Field, inputCls, Notice, Spinner } from '../components/ui'
import { diffDays, todayISO } from '../engine/dates'
import { MEDICAL_DISCLAIMER, MIN_AGE } from '../content/labels'
import { DEFAULT_PREFS, type Regularity } from '../types'

const REG: { id: Regularity; label: string }[] = [
  { id: 'regular', label: 'Pretty regular' }, { id: 'somewhat', label: 'Somewhat variable' },
  { id: 'irregular', label: 'Quite irregular' }, { id: 'unsure', label: 'Not sure' },
]
const WELLNESS = ['Gentle movement', 'Sleep', 'Nutrition', 'Stress relief', 'Mood awareness', 'Learning about my body']

const ageFrom = (dob: string) => {
  const t = new Date(), b = new Date(dob)
  let a = t.getFullYear() - b.getFullYear()
  if (t < new Date(t.getFullYear(), b.getMonth(), b.getDate())) a--
  return a
}

export default function Onboarding() {
  const { user } = useAuth()
  const { profile, ready } = useData()
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [name, setName] = useState(''); const [dob, setDob] = useState(''); const [adult, setAdult] = useState(false)
  const [lmp, setLmp] = useState(''); const [cycle, setCycle] = useState(''); const [period, setPeriod] = useState('')
  const [reg, setReg] = useState<Regularity>('unsure'); const [prefs, setPrefs] = useState<string[]>([])
  const [greeting, setGreeting] = useState(DEFAULT_PREFS.greeting); const [ack, setAck] = useState(false)
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)

  if (!ready) return <Spinner />
  if (profile?.onboarded) return <Navigate to="/app" replace />

  const today = todayISO()
  const next = () => {
    setErr('')
    if (step === 0) {
      if (!name.trim()) return setErr('What would you like to be called?')
      if (name.trim().length > 40) return setErr('That name is a little long; 40 characters or fewer, please.')
      if (dob) { if (dob > today) return setErr('Date of birth can\u2019t be in the future.'); if (ageFrom(dob) < MIN_AGE) return setErr(`Luna is for people aged ${MIN_AGE} and over.`) }
      else if (!adult) return setErr(`Please enter your date of birth or confirm you are ${MIN_AGE} or older.`)
    }
    if (step === 1) {
      if (lmp && lmp > today) return setErr('The last period start date can\u2019t be in the future.')
      if (lmp && diffDays(today, lmp) > 365) return setErr('That date is over a year ago. Leave it blank and log your next period instead.')
      if (cycle && (+cycle < 18 || +cycle > 60 || !Number.isInteger(+cycle))) return setErr('Average cycle length should be a whole number between 18 and 60 days.')
      if (period && (+period < 1 || +period > 14 || !Number.isInteger(+period))) return setErr('Average period length should be a whole number between 1 and 14 days.')
    }
    setStep(step + 1)
  }

  const finish = async () => {
    if (!user) return
    if (!ack) return setErr('Please acknowledge the note above to continue.')
    setBusy(true); setErr('')
    try {
      await saveProfile(user.uid, {
        preferredName: name.trim(), dob: dob || undefined, ageConfirmed: true,
        avgCycle: cycle ? +cycle : 28, avgPeriod: period ? +period : 5,
        regularity: reg, wellnessPrefs: prefs, onboarded: true, createdAt: Date.now(),
      })
      await savePrefs(user.uid, { ...DEFAULT_PREFS, greeting: greeting.trim() || DEFAULT_PREFS.greeting })
      if (lmp) await saveCycle(user.uid, { id: newId(user.uid, 'cycles'), startDate: lmp })
      nav('/app', { replace: true })
    } catch { setErr('We couldn\u2019t save that just now. Please check your connection and try again.'); setBusy(false) }
  }

  const steps = [
    <div key="0" className="space-y-4">
      <Field label="What should Luna call you?"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus /></Field>
      <Field label="Date of birth (optional if you confirm below)" hint="Only used to confirm eligibility."><input className={inputCls} type="date" max={today} value={dob} onChange={(e) => setDob(e.target.value)} /></Field>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-5 w-5 accent-[#D98C9A]" checked={adult} onChange={(e) => setAdult(e.target.checked)} />I confirm I am {MIN_AGE} or older.</label>
    </div>,
    <div key="1" className="space-y-4">
      <Notice>All of this is optional, and you can change it any time. Luna refines its estimates from what you log.</Notice>
      <Field label="First day of your last period" hint="You can leave this blank and log it later."><input className={inputCls} type="date" max={today} value={lmp} onChange={(e) => setLmp(e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Usual cycle length (days)"><input className={inputCls} inputMode="numeric" placeholder="e.g. 29" value={cycle} onChange={(e) => setCycle(e.target.value.replace(/\D/g, ''))} /></Field>
        <Field label="Usual period length (days)"><input className={inputCls} inputMode="numeric" placeholder="e.g. 5" value={period} onChange={(e) => setPeriod(e.target.value.replace(/\D/g, ''))} /></Field>
      </div>
      <p className="text-xs text-charcoal/60">Not sure? Skip these. Luna will start from typical values and clearly say it is estimating.</p>
    </div>,
    <div key="2" className="space-y-5">
      <div><p className="mb-2 text-sm font-medium">How regular are your cycles?</p><div className="flex flex-wrap gap-2">{REG.map((r) => <Chip key={r.id} active={reg === r.id} onClick={() => setReg(r.id)}>{r.label}</Chip>)}</div></div>
      <div><p className="mb-2 text-sm font-medium">What would you like support with? <span className="font-normal text-charcoal/60">(optional)</span></p>
        <div className="flex flex-wrap gap-2">{WELLNESS.map((w) => <Chip key={w} active={prefs.includes(w)} onClick={() => setPrefs(prefs.includes(w) ? prefs.filter((x) => x !== w) : [...prefs, w])}>{w}</Chip>)}</div></div>
    </div>,
    <div key="3" className="space-y-4">
      <Field label="Your greeting" hint="Shown on your dashboard. Make it yours."><input className={inputCls} value={greeting} onChange={(e) => setGreeting(e.target.value)} maxLength={60} /></Field>
      <Notice tone="warn">{MEDICAL_DISCLAIMER}</Notice>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-5 w-5 accent-[#D98C9A]" checked={ack} onChange={(e) => setAck(e.target.checked)} />I understand Luna gives estimates and is not a medical tool or contraception.</label>
    </div>,
  ]
  const titles = ['Let\u2019s start with you', 'Your cycle so far', 'A few preferences', 'One last thing']

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center justify-center gap-2"><Moon className="text-rose" strokeWidth={1.6} /><span className="font-display text-2xl">Luna</span></div>
        <div className="rounded-3xl border border-blush bg-white/85 p-7 shadow-soft">
          <div className="mb-5 flex gap-1.5" aria-label={`Step ${step + 1} of 4`}>{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-rose' : 'bg-blush'}`} />)}</div>
          <h1 className="mb-5 font-display text-3xl">{titles[step]}</h1>
          {steps[step]}
          {err && <div className="mt-4"><Notice tone="error">{err}</Notice></div>}
          <div className="mt-6 flex justify-between gap-3">
            {step > 0 ? <Button variant="ghost" onClick={() => { setErr(''); setStep(step - 1) }}>Back</Button> : <span />}
            <div className="flex gap-2">
              {(step === 1 || step === 2) && <Button variant="soft" onClick={() => { setErr(''); setStep(step + 1) }}>Skip</Button>}
              {step < 3 ? <Button onClick={next}>Continue</Button> : <Button onClick={finish} disabled={busy}>{busy ? 'Saving…' : 'Enter Luna'}</Button>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

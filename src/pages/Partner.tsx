import { useEffect, useState } from 'react'
import { Copy, HeartHandshake, ShieldOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import * as repo from '../data/repo'
import { useCycleState } from '../hooks'
import { Button, Card, Field, inputCls, Notice, PageHeader, Toggle } from '../components/ui'
import { formatDate } from '../engine/dates'
import type { Sharing } from '../types'

const ITEMS: { key: 'shareNextPeriod' | 'shareWellness' | 'shareNotes' | 'shareSupport'; title: string; desc: string }[] = [
  { key: 'shareNextPeriod', title: 'Upcoming period estimate', desc: 'Only the estimated date of your next period.' },
  { key: 'shareWellness', title: 'General wellness message', desc: 'A message you write, such as a gentle reminder.' },
  { key: 'shareNotes', title: 'Personal note', desc: 'A note you choose to write for them.' },
  { key: 'shareSupport', title: 'Support preferences', desc: 'What kind of support helps you, in your words.' },
]

function ShareCard({ s }: { s: Sharing }) {
  const { user } = useAuth()
  const { pred } = useCycleState()
  const { profile } = useData()
  const [t, setT] = useState({ wellnessReminder: s.wellnessReminder ?? '', notes: s.notes ?? '', supportPrefs: s.supportPrefs ?? '' })
  const [msg, setMsg] = useState('')
  if (!user) return null

  const write = async (patch: Partial<Sharing>, texts = t) => {
    const m = { ...s, ...patch }
    try {
      await repo.saveSharing(user.uid, {
        enabled: m.enabled, ownerUid: user.uid, ownerName: profile?.preferredName ?? '', partnerUid: s.partnerUid,
        shareNextPeriod: m.shareNextPeriod, shareWellness: m.shareWellness, shareNotes: m.shareNotes, shareSupport: m.shareSupport,
        // Only opted-in fields are ever written; everything else is absent from the document.
        nextPeriodEstimate: m.enabled && m.shareNextPeriod ? pred?.nextPeriodStart : undefined,
        wellnessReminder: m.enabled && m.shareWellness ? texts.wellnessReminder.slice(0, 500) : undefined,
        notes: m.enabled && m.shareNotes ? texts.notes.slice(0, 1000) : undefined,
        supportPrefs: m.enabled && m.shareSupport ? texts.supportPrefs.slice(0, 1000) : undefined,
        updatedAt: Date.now(),
      })
      setMsg('Updated.')
    } catch { setMsg('We couldn’t update that. Please try again.') }
  }
  const revoke = async () => { if (confirm('Stop sharing and remove this person’s access now?')) await repo.removeSharing(user.uid, s.partnerUid) }
  const text = (k: keyof typeof t, rows = 2, max = 500) => <textarea className={`${inputCls} mt-2 py-2`} rows={rows} maxLength={max} value={t[k]} onChange={(e) => setT({ ...t, [k]: e.target.value })} />

  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-xs text-charcoal/60">Shared with partner ID</p><p className="break-all font-mono text-sm">{s.partnerUid}</p></div>
        <div className="flex items-center gap-2 text-sm">{s.enabled ? 'Active' : 'Paused'}<Toggle label="Sharing active" checked={s.enabled} onChange={(v) => write({ enabled: v })} /></div>
      </div>
      <p className="text-sm text-charcoal/65">Nothing is shared until you switch an item on below.</p>
      {ITEMS.map((i) => (
        <div key={i.key} className="rounded-2xl bg-blush/40 p-4">
          <div className="flex items-center justify-between gap-3"><div><p className="font-medium">{i.title}</p><p className="text-xs text-charcoal/65">{i.desc}</p></div>
            <Toggle label={i.title} checked={s[i.key]} onChange={(v) => write({ [i.key]: v })} /></div>
          {i.key === 'shareWellness' && s.shareWellness && text('wellnessReminder')}
          {i.key === 'shareNotes' && s.shareNotes && text('notes', 3, 1000)}
          {i.key === 'shareSupport' && s.shareSupport && text('supportPrefs', 3, 1000)}
        </div>
      ))}
      {(s.shareWellness || s.shareNotes || s.shareSupport) && <Button variant="soft" onClick={() => write({})}>Save messages</Button>}
      {msg && <p role="status" className="text-sm text-charcoal/70">{msg}</p>}
      <Button variant="danger" onClick={revoke}><ShieldOff size={16} />Revoke access now</Button>
    </Card>
  )
}

export default function Partner() {
  const { user } = useAuth()
  const [mine, setMine] = useState<Sharing[]>([])
  const [withMe, setWithMe] = useState<Sharing[]>([])
  const [pid, setPid] = useState(''); const [err, setErr] = useState(''); const [copied, setCopied] = useState(false)
  const { profile } = useData()
  const uid = user?.uid

  useEffect(() => {
    if (!uid) return
    const a = repo.subscribe(uid, 'sharing', (_i, d) => d as unknown as Sharing, setMine, () => undefined)
    const b = repo.subscribeSharedWithMe(uid, setWithMe, () => undefined)
    return () => { a(); b() }
  }, [uid])
  if (!uid) return null

  const start = async () => {
    const id = pid.trim()
    if (!/^[A-Za-z0-9]{20,40}$/.test(id)) return setErr('That doesn’t look like a Luna partner ID. Ask them to copy it from their Partner support page.')
    if (id === uid) return setErr('That’s your own ID. Enter your partner’s.')
    if (mine.some((m) => m.partnerUid === id)) return setErr('You’re already sharing with that person.')
    setErr('')
    await repo.saveSharing(uid, { enabled: true, ownerUid: uid, ownerName: profile?.preferredName ?? '', partnerUid: id,
      shareNextPeriod: false, shareWellness: false, shareNotes: false, shareSupport: false, updatedAt: Date.now() })
    setPid('')
  }

  return (
    <div>
      <PageHeader title="Partner support" subtitle="Optional, and off unless you turn it on." />
      <div className="mb-5"><Notice>You are always in control. A partner can <strong>never</strong> open your dashboard, and your period history, symptoms, moods, and reproductive or sexual health information are never shared. You choose each item below, and can revoke access instantly.</Notice></div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Card><h2 className="font-display text-xl">Share with someone</h2>
            <p className="mt-1 text-sm text-charcoal/65">Ask your partner to open this page on their own Luna account and send you their partner ID.</p>
            <Field label="Their partner ID" error={err}><input className={inputCls} value={pid} onChange={(e) => setPid(e.target.value)} /></Field>
            <Button className="mt-3" onClick={start}><HeartHandshake size={16} />Start sharing</Button></Card>
          {mine.map((s) => <ShareCard key={s.partnerUid} s={s} />)}
        </div>
        <div className="space-y-5">
          <Card><h2 className="font-display text-xl">Your partner ID</h2>
            <p className="mt-1 text-sm text-charcoal/65">Give this to someone only if you want them to be able to share support information <em>with you</em>.</p>
            <p className="mt-3 break-all rounded-2xl bg-blush/50 p-3 font-mono text-sm">{uid}</p>
            <Button variant="soft" className="mt-3" onClick={async () => { await navigator.clipboard.writeText(uid); setCopied(true) }}><Copy size={16} />{copied ? 'Copied' : 'Copy'}</Button></Card>
          <Card><h2 className="font-display text-xl">Shared with you</h2>
            {!withMe.length ? <p className="mt-2 text-sm text-charcoal/65">Nobody is sharing anything with you right now.</p> : withMe.map((s) => (
              <div key={s.ownerUid} className="mt-3 space-y-2 rounded-2xl bg-lavender/15 p-4 text-sm">
                <p className="font-medium">From {s.ownerName || 'your partner'}</p>
                {s.shareNextPeriod && s.nextPeriodEstimate && <p>Estimated next period: <strong>{formatDate(s.nextPeriodEstimate, { day: 'numeric', month: 'long' })}</strong> (an estimate, not a certainty)</p>}
                {s.shareWellness && s.wellnessReminder && <p>{s.wellnessReminder}</p>}
                {s.shareNotes && s.notes && <p>“{s.notes}”</p>}
                {s.shareSupport && s.supportPrefs && <p><span className="text-charcoal/60">What helps: </span>{s.supportPrefs}</p>}
                {!(s.shareNextPeriod || s.shareWellness || s.shareNotes || s.shareSupport) && <p className="text-charcoal/60">Nothing has been shared yet.</p>}
              </div>))}</Card>
        </div>
      </div>
    </div>
  )
}

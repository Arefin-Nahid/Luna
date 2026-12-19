import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, KeyRound, Trash2, Upload } from 'lucide-react'
import { friendlyAuthError, useAuth } from '../context/AuthContext'
import { deleteAllUserData, exportAll, newId, writeImport } from '../data/repo'
import { useData } from '../context/DataContext'
import { planImport } from '../data/importer'
import { todayISO } from '../engine/dates'
import { Button, Card, Field, inputCls, Modal, Notice, PageHeader } from '../components/ui'

export default function Privacy() {
  const { user, reset, reauth, removeAccount } = useAuth()
  const nav = useNavigate()
  const { cycles, logs } = useData()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ t: 'ok' | 'error'; s: string } | null>(null)
  const [del, setDel] = useState(false); const [pw, setPw] = useState(''); const [word, setWord] = useState('')
  const usesPassword = !!user?.providerData.some((p) => p.providerId === 'password')

  const doExport = async () => {
    if (!user) return
    setBusy(true); setMsg(null)
    try {
      const data = await exportAll(user.uid)
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      const a = document.createElement('a'); a.href = url; a.download = `luna-export-${new Date().toISOString().slice(0, 10)}.json`; a.click()
      URL.revokeObjectURL(url)
      setMsg({ t: 'ok', s: 'Your data has been downloaded.' })
    } catch { setMsg({ t: 'error', s: 'We couldn’t export your data. Please try again.' }) } finally { setBusy(false) }
  }
  const doImport = async (file?: File) => {
    if (!user || !file) return
    setMsg(null)
    if (file.size > 5_000_000) return setMsg({ t: 'error', s: 'That file is too large to be a Luna export.' })
    let raw: unknown
    try { raw = JSON.parse(await file.text()) } catch { return setMsg({ t: 'error', s: 'That file isn’t valid JSON.' }) }
    const plan = planImport(raw, cycles, new Set(Object.keys(logs)), todayISO(), () => newId(user.uid, 'cycles'))
    if (plan.problems.length) return setMsg({ t: 'error', s: plan.problems[0] })
    setBusy(true)
    try {
      await writeImport(user.uid, plan.cycles, plan.logs)
      const sk = plan.skipped.cycles + plan.skipped.logs
      setMsg({ t: 'ok', s: `Imported ${plan.cycles.length} periods and ${plan.logs.length} daily logs.${sk ? ` Skipped ${sk} that were invalid, overlapping or already recorded; nothing existing was changed.` : ''}` })
    } catch { setMsg({ t: 'error', s: 'We couldn’t import that file. Nothing was lost; please try again.' }) } finally { setBusy(false) }
  }
  const doReset = async () => {
    if (!user?.email) return
    try { await reset(user.email); setMsg({ t: 'ok', s: `A password reset link was sent to ${user.email}.` }) } catch (e) { setMsg({ t: 'error', s: friendlyAuthError(e) }) }
  }
  const doDelete = async () => {
    if (!user) return
    setBusy(true); setMsg(null)
    try {
      await reauth(usesPassword ? pw : undefined) // confirm identity first so nothing is half-deleted
      await deleteAllUserData(user.uid)
      await removeAccount()
      nav('/', { replace: true })
    } catch (e) {
      setMsg({ t: 'error', s: e instanceof Error && e.message === 'delete-incomplete' ? 'Some data couldn’t be confirmed as deleted, so your account was kept. Please try again.' : friendlyAuthError(e) })
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Privacy & security" subtitle="Your data is yours. Always." />
      {msg && <div className="mb-4"><Notice tone={msg.t === 'ok' ? 'info' : 'error'}>{msg.s}</Notice></div>}
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="space-y-3"><h2 className="font-display text-xl">Your controls</h2>
          <Button variant="soft" onClick={doExport} disabled={busy}><Download size={16} />Export my data (JSON)</Button>
          <label className="block">
            <span className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-blush px-4 text-sm font-medium focus-within:outline focus-within:outline-2 focus-within:outline-primary">
              <Upload size={16} />Import from a Luna export (JSON)
            </span>
            <input type="file" accept="application/json,.json" className="sr-only" disabled={busy}
              onChange={(e) => { void doImport(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          <p className="text-xs text-charcoal/65">Imports periods and daily logs only. Existing records are never overwritten.</p>
          {usesPassword && <Button variant="soft" onClick={doReset}><KeyRound size={16} />Email me a password reset link</Button>}
          <Button variant="danger" onClick={() => { setDel(true); setMsg(null) }}><Trash2 size={16} />Delete my account &amp; data</Button>
        </Card>
        <Card className="text-sm text-charcoal/80"><h2 className="font-display text-xl">Security</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5"><li>Sign-in is handled by Firebase Authentication; Luna never sees your Google password.</li><li>Server-side rules mean only you can read or change your records. A partner can never open your dashboard.</li><li>Data is encrypted in transit and at rest by Google Cloud.</li></ul></Card>
        <Card className="text-sm leading-relaxed text-charcoal/80 md:col-span-2">
          <h2 className="font-display text-xl">Privacy policy</h2>
          <p className="mt-2"><strong>What Luna stores.</strong> Only what you enter: your name, optional date of birth, cycle and period dates, daily logs (symptoms, moods, sleep, energy, notes), reminder settings, and optional sharing settings. Luna asks for nothing it doesn’t need.</p>
          <p className="mt-2"><strong>Where it lives.</strong> In Google Firebase (Cloud Firestore and Authentication), tied to your account.</p>
          <p className="mt-2"><strong>What Luna never does.</strong> It does not use your health information for advertising, does not sell or share it, and does not run product analytics on it.</p>
          <p className="mt-2"><strong>Sharing.</strong> Nothing is shared unless you turn on Partner support and choose specific items. You can revoke access instantly, and your history, symptoms, moods and reproductive or sexual health information are never shared.</p>
          <p className="mt-2"><strong>Your rights.</strong> You can export everything, correct or delete individual entries, or delete your whole account and all of its data from this page at any time. Deletion is permanent.</p>
          <p className="mt-2"><strong>Reminders.</strong> Notifications use discreet wording and never mention health details.</p>
        </Card>
      </div>

      <Modal open={del} onClose={() => !busy && setDel(false)} title="Delete everything?">
        <div className="space-y-4">
          <Notice tone="error">This permanently deletes your account, cycles, logs, reminders and sharing settings. It cannot be undone. Consider exporting first.</Notice>
          {usesPassword && <Field label="Confirm your password"><input type="password" className={inputCls} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>}
          {!usesPassword && <p className="text-sm text-charcoal/70">You’ll be asked to confirm with Google.</p>}
          <Field label="Type DELETE to confirm"><input className={inputCls} value={word} onChange={(e) => setWord(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDel(false)} disabled={busy}>Cancel</Button>
            <Button variant="danger" onClick={doDelete} disabled={busy || word !== 'DELETE' || (usesPassword && !pw)}>{busy ? 'Deleting…' : 'Delete permanently'}</Button></div>
        </div>
      </Modal>
    </div>
  )
}

import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import LunaMark from '../components/LunaMark'
import { isNativeApp } from '../lib/platform'
import { friendlyAuthError, useAuth } from '../context/AuthContext'
import { Button, Field, inputCls, Notice } from '../components/ui'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Shell({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2"><LunaMark size={34} /><span className="font-display text-2xl">Luna</span></Link>
        <div className="rounded-2xl border border-line bg-surface/85 p-7 shadow-soft">
          <h1 className="font-display text-3xl">{title}</h1>
          <p className="mb-5 mt-1 text-sm text-charcoal/65">{sub}</p>
          {children}
        </div>
      </div>
    </div>
  )
}

function GoogleButton({ onError }: { onError: (m: string) => void }) {
  const { google } = useAuth()
  // Google's popup sign-in needs a normal web origin, so it is offered on the website only.
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  if (isNativeApp()) return null
  return (
    <Button type="button" variant="soft" className="w-full" disabled={busy}
      onClick={async () => { setBusy(true); try { await google(); nav('/app') } catch (e) { onError(friendlyAuthError(e)) } finally { setBusy(false) } }}>
      Continue with Google
    </Button>
  )
}

export function Login() {
  const { signIn, user } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState(''); const [pw, setPw] = useState('')
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/app" replace />
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!EMAIL.test(email)) return setErr('Please enter a valid email address.')
    if (!pw) return setErr('Please enter your password.')
    setBusy(true); setErr('')
    try { await signIn(email.trim(), pw); nav('/app') } catch (x) { setErr(friendlyAuthError(x)) } finally { setBusy(false) }
  }
  return (
    <Shell title="Welcome back" sub="Your space is just as you left it.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err && <Notice tone="error">{err}</Notice>}
        <Field label="Email"><input className={inputCls} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password"><input className={inputCls} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Button className="w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
        <GoogleButton onError={setErr} />
      </form>
      <div className="mt-5 flex justify-between text-sm"><Link className="text-primary underline" to="/forgot">Forgot password?</Link><Link className="text-primary underline" to="/register">Create account</Link></div>
    </Shell>
  )
}

export function Register() {
  const { signUp, user } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('')
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/app" replace />
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!EMAIL.test(email)) return setErr('Please enter a valid email address.')
    if (pw.length < 8) return setErr('Your password needs at least 8 characters.')
    if (pw !== pw2) return setErr('The two passwords don’t match.')
    setBusy(true); setErr('')
    try { await signUp(email.trim(), pw); nav('/onboarding') } catch (x) { setErr(friendlyAuthError(x)) } finally { setBusy(false) }
  }
  return (
    <Shell title="Create your space" sub="Private by design. Only you can see what you log.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err && <Notice tone="error">{err}</Notice>}
        <Field label="Email"><input className={inputCls} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Password" hint="At least 8 characters."><input className={inputCls} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Field label="Confirm password"><input className={inputCls} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
        <Button className="w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</Button>
        <GoogleButton onError={setErr} />
      </form>
      <p className="mt-5 text-center text-sm">Already have an account? <Link className="text-primary underline" to="/login">Sign in</Link></p>
    </Shell>
  )
}

export function Forgot() {
  const { reset } = useAuth()
  const [email, setEmail] = useState(''); const [err, setErr] = useState(''); const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!EMAIL.test(email)) return setErr('Please enter a valid email address.')
    setBusy(true); setErr('')
    try { await reset(email.trim()); setSent(true) } catch (x) {
      // Don't reveal whether an account exists.
      if ((x as { code?: string }).code === 'auth/user-not-found') setSent(true); else setErr(friendlyAuthError(x))
    } finally { setBusy(false) }
  }
  return (
    <Shell title="Reset your password" sub="We’ll email you a secure link to choose a new one.">
      {sent ? <Notice>If an account exists for that email, a reset link is on its way. Check your inbox (and spam folder).</Notice> : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {err && <Notice tone="error">{err}</Notice>}
          <Field label="Email"><input className={inputCls} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Button className="w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</Button>
        </form>)}
      <p className="mt-5 text-center text-sm"><Link className="text-primary underline" to="/login">Back to sign in</Link></p>
    </Shell>
  )
}

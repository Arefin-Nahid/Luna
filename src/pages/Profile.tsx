import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { savePrefs, saveProfile } from '../data/repo'
import InstallApp from '../components/InstallApp'
import { Button, Card, Chip, Field, inputCls, Notice, PageHeader, Toggle } from '../components/ui'
import { applyTheme, type ThemePref } from '../lib/theme'
import type { Lang, Regularity } from '../types'

const THEMES: [ThemePref, string][] = [['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']]
const readTheme = (): ThemePref => { try { const t = localStorage.getItem('luna-theme'); return t === 'light' || t === 'dark' ? t : 'system' } catch { return 'system' } }

const REG: Regularity[] = ['regular', 'somewhat', 'irregular', 'unsure']

export default function Profile() {
  const { user, logout } = useAuth()
  const { profile, prefs } = useData()
  const nav = useNavigate()
  const [name, setName] = useState(profile?.preferredName ?? '')
  const [cycle, setCycle] = useState(String(profile?.avgCycle ?? 28)); const [period, setPeriod] = useState(String(profile?.avgPeriod ?? 5))
  const [reg, setReg] = useState<Regularity>(profile?.regularity ?? 'unsure')
  const [greeting, setGreeting] = useState(prefs.greeting)
  const [theme, setThemeState] = useState<ThemePref>(readTheme)
  const pickTheme = (t: ThemePref) => { setThemeState(t); applyTheme(t) }
  const [msg, setMsg] = useState<{ t: 'ok' | 'error'; s: string } | null>(null)

  const save = async () => {
    if (!user || !profile) return
    if (!name.trim() || name.length > 40) return setMsg({ t: 'error', s: 'Please enter a name of up to 40 characters.' })
    if (!(+cycle >= 18 && +cycle <= 60)) return setMsg({ t: 'error', s: 'Cycle length should be 18 to 60 days.' })
    if (!(+period >= 1 && +period <= 14)) return setMsg({ t: 'error', s: 'Period length should be 1 to 14 days.' })
    try {
      await saveProfile(user.uid, { ...profile, preferredName: name.trim(), avgCycle: +cycle, avgPeriod: +period, regularity: reg })
      await savePrefs(user.uid, { ...prefs, greeting: greeting.trim() || 'Hello, Beautiful.' })
      setMsg({ t: 'ok', s: 'Saved.' })
    } catch { setMsg({ t: 'error', s: 'We couldn’t save that. Please try again.' }) }
  }
  const setLang = (l: Lang) => user && savePrefs(user.uid, { ...prefs, language: l })

  return (
    <div>
      <PageHeader title="Personal profile" subtitle="A little space dedicated entirely to you." />
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="mb-1 text-lg">Appearance</h2>
          <p className="mb-3 text-sm text-charcoal/70">Saved on this device.</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Theme">
            {THEMES.map(([v, l]) => <Chip key={v} active={theme === v} onClick={() => pickTheme(v)}>{l}</Chip>)}
          </div>
          <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-4">
            <div><p className="text-sm font-medium">Hide fertility estimates</p><p className="text-xs text-charcoal/70">Removes ovulation and fertile-window dates from the dashboard.</p></div>
            <Toggle label="Hide fertility estimates" checked={!!prefs.hideFertility} onChange={(v) => user && savePrefs(user.uid, { ...prefs, hideFertility: v })} />
          </div>
        </Card>
        <Card className="space-y-4">
          <Field label="Preferred name"><input className={inputCls} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Dashboard greeting"><input className={inputCls} maxLength={60} value={greeting} onChange={(e) => setGreeting(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Usual cycle (days)"><input className={inputCls} inputMode="numeric" value={cycle} onChange={(e) => setCycle(e.target.value.replace(/\D/g, ''))} /></Field>
            <Field label="Usual period (days)"><input className={inputCls} inputMode="numeric" value={period} onChange={(e) => setPeriod(e.target.value.replace(/\D/g, ''))} /></Field>
          </div>
          <div><p className="mb-2 text-sm font-medium">Cycle regularity</p><div className="flex flex-wrap gap-2">{REG.map((r) => <Chip key={r} active={reg === r} onClick={() => setReg(r)}>{r[0].toUpperCase() + r.slice(1)}</Chip>)}</div></div>
          <p className="text-xs text-charcoal/60">These starting values are used only until Luna has enough of your own recorded cycles.</p>
          {msg && <Notice tone={msg.t === 'ok' ? 'info' : 'error'}>{msg.s}</Notice>}
          <Button onClick={save}>Save changes</Button>
        </Card>
        <div className="space-y-5">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-4"><div><p className="font-medium">Welcome screen</p><p className="text-sm text-charcoal/65">A soft greeting when you open Luna.</p></div>
              <Toggle label="Welcome screen" checked={prefs.welcomeScreen} onChange={(v) => user && savePrefs(user.uid, { ...prefs, welcomeScreen: v })} /></div>
            <div><p className="mb-2 font-medium">Notification language</p><div className="flex gap-2"><Chip active={prefs.language === 'en'} onClick={() => setLang('en')}>English</Chip><Chip active={prefs.language === 'bn'} onClick={() => setLang('bn')}>বাংলা</Chip></div></div>
          </Card>
          <Card><p className="mb-2 font-medium">Get the Luna app</p><InstallApp className="!justify-start text-sm" /></Card>
          <Card><p className="text-sm text-charcoal/65">Signed in as <strong>{user?.email}</strong></p>
            <Button variant="soft" className="mt-3" onClick={async () => { await logout(); nav('/') }}><LogOut size={16} />Sign out</Button></Card>
        </div>
      </div>
    </div>
  )
}

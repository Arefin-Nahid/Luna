import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useAuth } from './AuthContext'
import { DEFAULT_PREFS, type Cycle, type DailyLog, type Preferences, type Profile, type Reminder } from '../types'
import * as repo from '../data/repo'
import { FALLBACK, type Defaults, type PeriodRecord } from '../engine/cycle'

interface DataCtx {
  ready: boolean
  error: string | null
  profile: Profile | null
  prefs: Preferences
  cycles: Cycle[]
  logs: Record<string, DailyLog>
  reminders: Reminder[]
  periods: PeriodRecord[]
  defaults: Defaults
  /** offline: no connection · pending: local changes waiting to upload · synced */
  sync: 'offline' | 'pending' | 'synced'
}
const Ctx = createContext<DataCtx | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const uid = user?.uid
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileReady, setProfileReady] = useState(false)
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS)
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [logs, setLogs] = useState<Record<string, DailyLog>>({})
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [error, setError] = useState<string | null>(null)
  const [pend, setPend] = useState<Record<string, boolean>>({})
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  useEffect(() => {
    setProfile(null); setProfileReady(false); setCycles([]); setLogs({}); setReminders([]); setPrefs(DEFAULT_PREFS); setPend({})
    if (!uid) return
    const onErr = (e: Error) => setError(e.message.includes('permission') ? 'We couldn\u2019t reach your data (permissions). Please sign in again.' : 'We had trouble loading your data. Please check your connection.')
    const un = [
      onSnapshot(doc(db, 'users', uid, 'profile', 'general'), (s) => { setProfile(s.exists() ? (s.data() as Profile) : null); setProfileReady(true); setError(null) }, onErr),
      onSnapshot(doc(db, 'users', uid, 'settings', 'preferences'), (s) => setPrefs(repo.prefsWithDefaults(s.data() as Partial<Preferences> | undefined)), onErr),
      repo.subscribe(uid, 'cycles', repo.mapCycle, setCycles, onErr, (v) => setPend((p) => ({ ...p, cycles: v }))),
      repo.subscribe(uid, 'dailyLogs', repo.mapLog, (rows) => setLogs(Object.fromEntries(rows.map((r) => [r.date, r]))), onErr, (v) => setPend((p) => ({ ...p, logs: v }))),
      repo.subscribe(uid, 'reminders', repo.mapReminder, setReminders, onErr, (v) => setPend((p) => ({ ...p, rem: v }))),
    ]
    return () => un.forEach((u) => u())
  }, [uid])

  const value = useMemo<DataCtx>(() => ({
    ready: !uid || profileReady, error, profile, prefs, cycles, logs, reminders,
    periods: cycles.map((c) => ({ id: c.id, startDate: c.startDate, endDate: c.endDate })),
    defaults: profile ? { cycleLength: profile.avgCycle, periodLength: profile.avgPeriod } : FALLBACK,
    sync: !online ? 'offline' : Object.values(pend).some(Boolean) ? 'pending' : 'synced',
  }), [uid, profileReady, error, profile, prefs, cycles, logs, reminders, pend, online])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useData = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useData outside DataProvider')
  return c
}

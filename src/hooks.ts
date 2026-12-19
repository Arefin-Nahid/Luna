import { useEffect, useState } from 'react'
import { useData } from './context/DataContext'
import { dayInfo, predict } from './engine/cycle'
import { addDays, todayISO } from './engine/dates'
import type { Lang, ReminderType, Sharing } from './types'
import { useAuth } from './context/AuthContext'
import * as repo from './data/repo'

/** Re-renders when the local date changes (e.g. app left open overnight). */
export function useToday() {
  const [d, setD] = useState(todayISO())
  useEffect(() => {
    const t = setInterval(() => setD(todayISO()), 60_000)
    return () => clearInterval(t)
  }, [])
  return d
}

export function useCycleState() {
  const { periods, defaults } = useData()
  const today = useToday()
  return { today, info: dayInfo(today, periods, defaults), pred: predict(periods, defaults) }
}

const TEXT: Record<Exclude<ReminderType, 'note'>, Record<Lang, string>> = {
  period: { en: 'Luna has a gentle heads-up for you.', bn: 'লুনার পক্ষ থেকে একটি ছোট্ট মনে করিয়ে দেওয়া।' },
  daily: { en: 'A moment for your daily check-in.', bn: 'আজকের চেক-ইনের একটু সময়।' },
  checkin: { en: 'Time for a little wellness check-in.', bn: 'একটু নিজের যত্ন নেওয়ার সময়।' },
}
export const reminderText = (type: Exclude<ReminderType, 'note'>, lang: Lang) => TEXT[type][lang]

const safeGet = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const safeSet = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* storage unavailable */ } }

/**
 * Fires enabled reminders while Luna is open. Wording is deliberately discreet:
 * no mention of periods, symptoms or health. (Background push when the app is
 * closed needs Firebase Cloud Messaging + a service worker: see PLAN.md.)
 */
export function useReminderRunner(onToast: (msg: string) => void) {
  const { reminders, prefs, periods, defaults } = useData()
  useEffect(() => {
    const check = () => {
      const now = new Date()
      const today = todayISO()
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      const pred = predict(periods, defaults)
      for (const r of reminders) {
        if (!r.enabled || hhmm < r.time || safeGet(`luna-fired-${r.id}`) === today) continue
        let due = false
        if (r.type === 'daily') due = true
        if (r.type === 'checkin') due = now.getDay() === (r.weekday ?? 0)
        if (r.type === 'note') due = true
        if (r.type === 'period') due = !!pred && addDays(pred.nextPeriodStart, -(r.daysBefore ?? 2)) === today
        if (!due) continue
        safeSet(`luna-fired-${r.id}`, today)
        const msg = r.type === 'note' ? (r.text ?? '') : reminderText(r.type, prefs.language)
        onToast(msg)
        if ('Notification' in window && Notification.permission === 'granted') new Notification('Luna', { body: msg })
      }
    }
    check()
    const t = setInterval(check, 30_000)
    return () => clearInterval(t)
  }, [reminders, prefs.language, periods, defaults, onToast])
}

/**
 * Keeps each ENABLED partner share's "next period estimate" current while Luna is
 * open. Only fields the owner opted into are ever written (see Partner page).
 */
export function useShareSync() {
  const { user } = useAuth()
  const { periods, defaults, profile } = useData()
  useEffect(() => {
    if (!user) return
    const uid = user.uid
    const pred = predict(periods, defaults)
    return repo.subscribe(uid, 'sharing', (_id, d) => d as unknown as Sharing, (rows) => {
      rows.forEach((s) => {
        if (!s.enabled || !s.shareNextPeriod) return
        const est = pred?.nextPeriodStart
        if (est && s.nextPeriodEstimate !== est) {
          void repo.saveSharing(uid, { ...s, nextPeriodEstimate: est, ownerName: profile?.preferredName ?? s.ownerName, updatedAt: Date.now() })
        }
      })
    }, () => undefined)
  }, [user, periods, defaults, profile?.preferredName])
}

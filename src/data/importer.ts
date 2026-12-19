import { validatePeriod } from '../engine/validate'
import type { Cycle, DailyLog, Flow } from '../types'

export interface ImportPlan {
  cycles: Cycle[]
  logs: DailyLog[]
  skipped: { cycles: number; logs: number }
  problems: string[]
}

const ISO = /^\d{4}-\d{2}-\d{2}$/
const FLOWS: Flow[] = ['light', 'medium', 'heavy']
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const strList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 60).slice(0, 30) : [])
const rating = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 1 && v <= 5 ? Math.round(v) : undefined)

/**
 * Validates a Luna JSON export before anything is written. Never throws on
 * bad content: unusable entries are skipped and counted. Existing data is
 * never overwritten: periods that overlap, and days that already have a log,
 * are skipped. Only periods and daily logs are imported.
 */
export function planImport(
  raw: unknown, existingCycles: { id?: string; startDate: string; endDate?: string }[],
  existingLogDates: Set<string>, today: string, newId: () => string,
): ImportPlan {
  const plan: ImportPlan = { cycles: [], logs: [], skipped: { cycles: 0, logs: 0 }, problems: [] }
  if (!isObj(raw) || raw.app !== 'Luna') { plan.problems.push('This file doesn’t look like a Luna export.'); return plan }

  const accepted = [...existingCycles]
  const rows = isObj(raw.cycles) ? Object.values(raw.cycles) : []
  for (const r of rows) {
    if (!isObj(r) || typeof r.startDate !== 'string') { plan.skipped.cycles++; continue }
    const endDate = typeof r.endDate === 'string' ? r.endDate : undefined
    if (validatePeriod({ startDate: r.startDate, endDate }, accepted, undefined, today)) { plan.skipped.cycles++; continue }
    const c: Cycle = { id: newId(), startDate: r.startDate, endDate }
    if (typeof r.flow === 'string' && FLOWS.includes(r.flow as Flow)) c.flow = r.flow as Flow
    if (r.spotting === true) c.spotting = true
    plan.cycles.push(c); accepted.push(c)
  }

  const logs = isObj(raw.dailyLogs) ? Object.entries(raw.dailyLogs) : []
  for (const [date, r] of logs) {
    if (!ISO.test(date) || date > today || existingLogDates.has(date) || !isObj(r)) { plan.skipped.logs++; continue }
    const l: DailyLog = { date, symptoms: strList(r.symptoms), moods: strList(r.moods) }
    if (typeof r.flow === 'string' && FLOWS.includes(r.flow as Flow)) l.flow = r.flow as Flow
    if (r.spotting === true) l.spotting = true
    const sleep = typeof r.sleep === 'number' && r.sleep >= 0 && r.sleep <= 24 ? r.sleep : undefined
    if (sleep !== undefined) l.sleep = sleep
    const energy = rating(r.energy); if (energy) l.energy = energy
    if (typeof r.activity === 'string' && r.activity.length <= 60) l.activity = r.activity
    if (typeof r.notes === 'string' && r.notes.length <= 2000) l.notes = r.notes
    plan.logs.push(l)
  }
  if (!plan.cycles.length && !plan.logs.length) plan.problems.push('Nothing in this file could be imported.')
  return plan
}

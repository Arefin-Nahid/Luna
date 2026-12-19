import { addDays, type ISODate } from './dates'
import { sortPeriods, type PeriodRecord } from './cycle'

export interface LogLite { date: ISODate; symptoms: string[]; moods: string[] }
export interface Insight { id: string; kind: 'symptom' | 'mood'; supporting: number; total: number }

const WINDOW = 5 // days before a period start
const MIN_CYCLES = 3
const MIN_SUPPORT = 3
const MIN_SHARE = 0.6
const MIN_BASELINE_DAYS = 10
const MIN_RATIO = 1.5

/**
 * Finds items that were logged in the 5 days before several previous periods.
 * Deliberately conservative: needs >=3 periods with logs, >=3 supporting periods,
 * >=60% of them, and (when enough baseline exists) a >=1.5x higher rate than other
 * days. Output is a description of what was LOGGED, never a diagnosis.
 */
export function preperiodInsights(
  periods: PeriodRecord[], logs: Record<ISODate, LogLite>,
): Insight[] {
  const starts = sortPeriods(periods).map((p) => p.startDate).slice(1)
  const windows = starts.map((s) => Array.from({ length: WINDOW }, (_, i) => addDays(s, -(i + 1))))
  const withData = windows.filter((w) => w.some((d) => logs[d]))
  if (withData.length < MIN_CYCLES) return []
  const inWindow = new Set(withData.flat())
  const allDays = Object.keys(logs)
  const baselineDays = allDays.filter((d) => !inWindow.has(d))
  const windowLogged = [...inWindow].filter((d) => logs[d])

  const items = new Map<string, 'symptom' | 'mood'>()
  Object.values(logs).forEach((l) => {
    l.symptoms.forEach((s) => items.set(s, 'symptom'))
    l.moods.forEach((m) => items.set(m, 'mood'))
  })
  const has = (l: LogLite, id: string, kind: 'symptom' | 'mood') =>
    (kind === 'symptom' ? l.symptoms : l.moods).includes(id)

  const out: Insight[] = []
  items.forEach((kind, id) => {
    const supporting = withData.filter((w) => w.some((d) => logs[d] && has(logs[d], id, kind))).length
    if (supporting < MIN_SUPPORT || supporting / withData.length < MIN_SHARE) return
    if (baselineDays.length >= MIN_BASELINE_DAYS) {
      const wRate = windowLogged.filter((d) => has(logs[d], id, kind)).length / windowLogged.length
      const bRate = baselineDays.filter((d) => has(logs[d], id, kind)).length / baselineDays.length
      if (bRate > 0 && wRate < MIN_RATIO * bRate) return
    }
    out.push({ id, kind, supporting, total: withData.length })
  })
  return out.sort((a, b) => b.supporting / b.total - a.supporting / a.total)
}

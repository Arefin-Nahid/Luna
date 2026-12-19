import { addDays, diffDays, type ISODate } from './dates'

export interface PeriodRecord { id?: string; startDate: ISODate; endDate?: ISODate }
export type Phase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal'
type Confidence = 'low' | 'moderate' | 'good'

export interface Defaults { cycleLength: number; periodLength: number }
export const FALLBACK: Defaults = { cycleLength: 28, periodLength: 5 }

/** Cycle lengths outside this range are treated as missed logs, not real cycles. */
const PLAUSIBLE_MIN = 15
const PLAUSIBLE_MAX = 90
const LUTEAL_DAYS = 14 // typical; true range ~10-16, so output is always a range

export const sortPeriods = (p: PeriodRecord[]) =>
  [...p].sort((a, b) => a.startDate.localeCompare(b.startDate))

export interface CycleStats {
  lengths: number[] // most recent last, plausible only
  count: number
  mean: number | null
  median: number | null
  sd: number | null
  min: number | null
  max: number | null
}

function cycleLengths(periods: PeriodRecord[]): number[] {
  const s = sortPeriods(periods)
  const out: number[] = []
  for (let i = 1; i < s.length; i++) {
    const len = diffDays(s[i].startDate, s[i - 1].startDate)
    if (len >= PLAUSIBLE_MIN && len <= PLAUSIBLE_MAX) out.push(len)
  }
  return out
}

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const sd = (a: number[]) => {
  if (a.length < 2) return 0
  const m = mean(a)
  return Math.sqrt(a.reduce((t, x) => t + (x - m) ** 2, 0) / (a.length - 1))
}

export function cycleStats(periods: PeriodRecord[]): CycleStats {
  const lengths = cycleLengths(periods)
  if (!lengths.length) return { lengths, count: 0, mean: null, median: null, sd: null, min: null, max: null }
  return {
    lengths, count: lengths.length, mean: mean(lengths), median: median(lengths),
    sd: sd(lengths), min: Math.min(...lengths), max: Math.max(...lengths),
  }
}

export function periodDurations(periods: PeriodRecord[]): number[] {
  return periods
    .filter((p) => p.endDate)
    .map((p) => diffDays(p.endDate!, p.startDate) + 1)
    .filter((d) => d >= 1 && d <= 14)
}

export const averagePeriodLength = (periods: PeriodRecord[], fb = FALLBACK.periodLength) => {
  const d = periodDurations(periods)
  return d.length ? Math.round(mean(d)) : fb
}

export interface Prediction {
  nextPeriodStart: ISODate
  nextPeriodRange: [ISODate, ISODate] // plausible earliest / latest
  ovulation: ISODate
  ovulationRange: [ISODate, ISODate]
  fertileWindow: [ISODate, ISODate]
  expectedCycleLength: number
  confidence: Confidence
  basedOnCycles: number
  usedDefaults: boolean
  uncertaintyDays: number
}

/**
 * Estimates the next cycle from history. Uses the median of up to the 6 most
 * recent plausible cycles (robust to a single outlier) and falls back to the
 * onboarding average when there is not enough history. Ovulation is estimated
 * backwards from the predicted next period (luteal phase ~14 days) -- NOT as
 * "day 14". All outputs are estimates; calendar methods cannot confirm ovulation.
 */
export function predict(
  periods: PeriodRecord[],
  defaults: Defaults = FALLBACK,
): Prediction | null {
  const s = sortPeriods(periods)
  if (!s.length) return null
  const last = s[s.length - 1].startDate
  const stats = cycleStats(periods)
  const recent = stats.lengths.slice(-6)
  const usedDefaults = recent.length < 2
  const expected = usedDefaults ? defaults.cycleLength : Math.round(median(recent))
  const variability = usedDefaults ? 3 : sd(recent)
  // Widen the range with variability, minimum +/-2 days; wider with little data.
  const uncertaintyDays = Math.max(2, Math.ceil(variability)) + (usedDefaults ? 2 : 0)
  const confidence: Confidence =
    recent.length >= 6 && variability <= 3 ? 'good' : recent.length >= 3 ? 'moderate' : 'low'

  const next = addDays(last, expected)
  const ovulation = addDays(next, -LUTEAL_DAYS)
  // Luteal length varies ~12-16 days; combine with cycle uncertainty.
  const ovSpread = uncertaintyDays + 1
  return {
    nextPeriodStart: next,
    nextPeriodRange: [addDays(next, -uncertaintyDays), addDays(next, uncertaintyDays)],
    ovulation,
    ovulationRange: [addDays(ovulation, -ovSpread), addDays(ovulation, ovSpread)],
    // Sperm survive up to ~5 days; egg viable ~12-24h -> estimated 6-day window.
    fertileWindow: [addDays(ovulation, -5), addDays(ovulation, 1)],
    expectedCycleLength: expected,
    confidence, basedOnCycles: recent.length, usedDefaults, uncertaintyDays,
  }
}

export type ConfidenceReason =
  | 'few-cycles' | 'using-defaults' | 'variable-cycles' | 'recent-outlier' | 'enough-consistent'

/**
 * Plain reasons behind the qualitative confidence level, so the UI can explain
 * itself. No percentages: with a handful of cycles, a number would be invented precision.
 */
export function confidenceReasons(periods: PeriodRecord[]): ConfidenceReason[] {
  const st = cycleStats(periods)
  const recent = st.lengths.slice(-6)
  const out: ConfidenceReason[] = []
  if (recent.length < 2) return ['using-defaults']
  if (recent.length < 3) out.push('few-cycles')
  if (recent.length >= 3 && sd(recent) > 3) out.push('variable-cycles')
  const med = median(recent)
  if (recent.length >= 3 && Math.abs(recent[recent.length - 1] - med) > 7) out.push('recent-outlier')
  if (!out.length && recent.length >= 4) out.push('enough-consistent')
  return out.length ? out : ['few-cycles']
}

export interface CycleDay {
  cycleDay: number // 1 = first day of bleeding
  phase: Phase
  cycleLength: number
  daysUntilNextPeriod: number
  isLate: boolean // today is past the predicted start with no new period logged
}

export function dayInfo(
  today: ISODate, periods: PeriodRecord[], defaults: Defaults = FALLBACK,
): CycleDay | null {
  const s = sortPeriods(periods).filter((p) => p.startDate <= today)
  if (!s.length) return null
  const cur = s[s.length - 1]
  const pred = predict(s, defaults)!
  const cycleDay = diffDays(today, cur.startDate) + 1
  const periodLen = cur.endDate
    ? diffDays(cur.endDate, cur.startDate) + 1
    : averagePeriodLength(periods, defaults.periodLength)
  const ovDay = diffDays(pred.ovulation, cur.startDate) + 1
  let phase: Phase
  if (cycleDay <= periodLen) phase = 'menstrual'
  else if (cycleDay < ovDay - 1) phase = 'follicular'
  else if (cycleDay <= ovDay + 1) phase = 'ovulation'
  else phase = 'luteal'
  const until = diffDays(pred.nextPeriodStart, today)
  return {
    cycleDay, phase, cycleLength: pred.expectedCycleLength,
    daysUntilNextPeriod: until, isLate: until < 0,
  }
}

export type Flag =
  | { kind: 'short-cycle'; days: number }
  | { kind: 'long-cycle'; days: number }
  | { kind: 'variable'; spread: number }
  | { kind: 'long-period'; days: number }
  | { kind: 'missed-or-gap'; days: number }

/** Educational pattern flags only -- never diagnoses. UI must suggest seeing a clinician. */
export function irregularities(periods: PeriodRecord[]): Flag[] {
  const flags: Flag[] = []
  const s = sortPeriods(periods)
  for (let i = 1; i < s.length; i++) {
    const len = diffDays(s[i].startDate, s[i - 1].startDate)
    if (len > PLAUSIBLE_MAX) flags.push({ kind: 'missed-or-gap', days: len })
    else if (len >= PLAUSIBLE_MIN && len < 21) flags.push({ kind: 'short-cycle', days: len })
    else if (len > 38) flags.push({ kind: 'long-cycle', days: len })
  }
  const st = cycleStats(periods)
  if (st.count >= 3 && st.max! - st.min! > 7) flags.push({ kind: 'variable', spread: st.max! - st.min! })
  periodDurations(periods).forEach((d) => d > 7 && flags.push({ kind: 'long-period', days: d }))
  return flags
}

export interface ProjectedCycle {
  periodStart: ISODate
  periodEnd: ISODate
  /** Estimated ovulation in the cycle that ENDS with periodStart. */
  ovulation: ISODate
  fertileWindow: [ISODate, ISODate]
}

/** Projects the next `n` period starts with their preceding ovulation/fertile estimates. */
export function projectCycles(
  periods: PeriodRecord[], defaults: Defaults = FALLBACK, n = 3,
): ProjectedCycle[] {
  const p = predict(periods, defaults)
  if (!p) return []
  const len = averagePeriodLength(periods, defaults.periodLength)
  const out: ProjectedCycle[] = []
  let start = p.nextPeriodStart
  for (let i = 0; i < n; i++) {
    const ov = addDays(start, -LUTEAL_DAYS)
    out.push({
      periodStart: start, periodEnd: addDays(start, len - 1), ovulation: ov,
      fertileWindow: [addDays(ov, -5), addDays(ov, 1)],
    })
    start = addDays(start, p.expectedCycleLength)
  }
  return out
}

/** Retrospective ovulation estimates for completed cycles (period-to-period). */
export function historicalOvulation(periods: PeriodRecord[]) {
  const s = sortPeriods(periods)
  const out: { cycleStart: ISODate; nextStart: ISODate; length: number; ovulation: ISODate }[] = []
  for (let i = 1; i < s.length; i++) {
    const length = diffDays(s[i].startDate, s[i - 1].startDate)
    if (length < PLAUSIBLE_MIN || length > PLAUSIBLE_MAX) continue
    out.push({
      cycleStart: s[i - 1].startDate, nextStart: s[i].startDate, length,
      ovulation: addDays(s[i].startDate, -LUTEAL_DAYS),
    })
  }
  return out
}

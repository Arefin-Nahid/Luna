import { diffDays, todayISO, type ISODate } from './dates'
import type { PeriodRecord } from './cycle'

export type PeriodIssue =
  | 'bad-date' | 'future' | 'end-before-start' | 'too-long' | 'overlap' | 'duplicate-start'

export const MAX_PERIOD_DAYS = 14
const ISO = /^\d{4}-\d{2}-\d{2}$/
const valid = (d: string) => ISO.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z'))

/**
 * Checks a period range against existing records. `editingId` excludes the
 * record being edited. A missing endDate means "still ongoing / unknown": it
 * counts as a single day for overlap checks. Pure; returns null when valid.
 */
export function validatePeriod(
  candidate: { startDate: string; endDate?: string },
  existing: PeriodRecord[],
  editingId?: string,
  today: ISODate = todayISO(),
): PeriodIssue | null {
  const { startDate, endDate } = candidate
  if (!valid(startDate) || (endDate && !valid(endDate))) return 'bad-date'
  if (startDate > today) return 'future'
  if (endDate) {
    if (endDate < startDate) return 'end-before-start'
    if (endDate > today) return 'future'
    if (diffDays(endDate, startDate) + 1 > MAX_PERIOD_DAYS) return 'too-long'
  }
  const end = endDate ?? startDate
  for (const p of existing) {
    if (editingId && p.id === editingId) continue
    if (p.startDate === startDate) return 'duplicate-start'
    const pEnd = p.endDate ?? p.startDate
    if (startDate <= pEnd && end >= p.startDate) return 'overlap'
  }
  return null
}

/** User-facing wording for each issue. */
export const PERIOD_ISSUE_TEXT: Record<PeriodIssue, string> = {
  'bad-date': 'That date isn’t valid.',
  future: 'A period can’t be logged in the future. Estimates for upcoming periods appear automatically.',
  'end-before-start': 'The end date must be on or after the start date.',
  'too-long': 'A period can be logged for up to 14 days. Please check the dates.',
  overlap: 'That overlaps a period you already logged. Edit the existing one in Period history instead.',
  'duplicate-start': 'You already have a period starting on that date.',
}

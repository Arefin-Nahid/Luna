import { describe, expect, it } from 'vitest'
import { addDays, diffDays } from './dates'
import { cycleLengths, cycleStats, dayInfo, irregularities, predict } from './cycle'

const mk = (start: string, lens: number[]) => {
  const out = [{ startDate: start }]
  lens.forEach((l) => out.push({ startDate: addDays(out[out.length - 1].startDate, l) }))
  return out
}

describe('dates', () => {
  it('counts days across DST boundaries and leap years', () => {
    expect(diffDays('2026-03-30', '2026-03-01')).toBe(29)
    expect(diffDays('2028-03-01', '2028-02-28')).toBe(2)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('cycle stats', () => {
  it('does not assume 28 days', () => {
    const p = mk('2026-01-01', [32, 33, 31, 32])
    expect(predict(p)!.expectedCycleLength).toBe(32)
    expect(predict(p)!.ovulation).toBe(addDays(predict(p)!.nextPeriodStart, -14))
  })
  it('ignores implausible gaps (missed logs)', () => {
    expect(cycleLengths(mk('2026-01-01', [28, 150, 29]))).toEqual([28, 29])
  })
  it('uses onboarding defaults with little data and says so', () => {
    const r = predict([{ startDate: '2026-06-01' }], { cycleLength: 35, periodLength: 5 })!
    expect(r.usedDefaults).toBe(true)
    expect(r.confidence).toBe('low')
    expect(r.nextPeriodStart).toBe('2026-07-06')
  })
  it('widens uncertainty for irregular cycles', () => {
    const reg = predict(mk('2026-01-01', [28, 28, 28, 28, 28, 28]))!
    const irr = predict(mk('2026-01-01', [24, 35, 27, 40, 26, 33]))!
    expect(irr.uncertaintyDays).toBeGreaterThan(reg.uncertaintyDays)
    expect(irr.confidence).not.toBe('good')
    expect(reg.confidence).toBe('good')
  })
  it('is robust to one outlier cycle', () => {
    expect(predict(mk('2026-01-01', [28, 28, 28, 60, 28]))!.expectedCycleLength).toBe(28)
  })
  it('stats sane', () => {
    const s = cycleStats(mk('2026-01-01', [26, 30]))
    expect(s.mean).toBe(28)
    expect(s.min).toBe(26)
  })
})

describe('dayInfo / phases', () => {
  const p = mk('2026-01-01', [28, 28, 28])
  const last = p[p.length - 1].startDate
  it('day 1 is menstrual, ovulation near day 15 for 28d cycle', () => {
    expect(dayInfo(last, p)!.phase).toBe('menstrual')
    expect(dayInfo(addDays(last, 14), p)!.phase).toBe('ovulation')
    expect(dayInfo(addDays(last, 8), p)!.phase).toBe('follicular')
    expect(dayInfo(addDays(last, 22), p)!.phase).toBe('luteal')
  })
  it('ovulation shifts in a 35-day cycle', () => {
    const q = mk('2026-01-01', [35, 35, 35])
    const l = q[q.length - 1].startDate
    expect(dayInfo(addDays(l, 14), q)!.phase).toBe('follicular')
    expect(dayInfo(addDays(l, 21), q)!.phase).toBe('ovulation')
  })
  it('flags late period instead of looping phases', () => {
    expect(dayInfo(addDays(last, 33), p)!.isLate).toBe(true)
  })
  it('null with no history', () => expect(dayInfo('2026-01-01', [])).toBeNull())
})

describe('irregularities', () => {
  it('flags without diagnosing', () => {
    const f = irregularities(mk('2026-01-01', [19, 45, 28, 27]))
    expect(f.some((x) => x.kind === 'short-cycle')).toBe(true)
    expect(f.some((x) => x.kind === 'long-cycle')).toBe(true)
    expect(f.some((x) => x.kind === 'variable')).toBe(true)
  })
})

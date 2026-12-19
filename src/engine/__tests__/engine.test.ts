import { describe, expect, it } from 'vitest'
import { addDays, diffDays } from '../dates'
import { cycleStats, predict, dayInfo, confidenceReasons, irregularities } from '../cycle'
import { validatePeriod } from '../validate'

const mk = (starts: string[]) => starts.map((startDate, i) => ({ id: String(i), startDate }))
const series = (first: string, lens: number[]) => {
  const out = [first]
  lens.forEach((l) => out.push(addDays(out[out.length - 1], l)))
  return mk(out)
}

describe('dates', () => {
  it('is stable across DST and leap days', () => {
    expect(addDays('2024-03-09', 2)).toBe('2024-03-11')
    expect(addDays('2024-02-28', 2)).toBe('2024-03-01')
    expect(diffDays('2025-01-01', '2024-01-01')).toBe(366)
  })
})

describe('predict', () => {
  it('returns null with no data', () => expect(predict([])).toBeNull())
  it('uses defaults and flags low confidence with one period', () => {
    const p = predict(mk(['2025-01-01']), { cycleLength: 30, periodLength: 5 })!
    expect(p.usedDefaults).toBe(true)
    expect(p.nextPeriodStart).toBe('2025-01-31')
    expect(p.confidence).toBe('low')
  })
  it('does not assume 28 days', () => {
    const p = predict(series('2025-01-01', [33, 33, 33, 33, 33, 33]))!
    expect(p.expectedCycleLength).toBe(33)
    expect(p.confidence).toBe('good')
  })
  it('ignores one outlier via the median', () => {
    const p = predict(series('2025-01-01', [28, 28, 55, 28, 28]))!
    expect(p.expectedCycleLength).toBe(28)
  })
  it('excludes implausible gaps (missed logs)', () => {
    expect(cycleStats(mk(['2025-01-01', '2025-06-01', '2025-06-29'])).lengths).toEqual([28])
  })
  it('widens the range for irregular cycles', () => {
    const a = predict(series('2025-01-01', [28, 28, 28, 28]))!
    const b = predict(series('2025-01-01', [24, 35, 26, 38]))!
    expect(b.uncertaintyDays).toBeGreaterThan(a.uncertaintyDays)
  })
  it('estimates ovulation backwards from the next period, as a range', () => {
    const p = predict(series('2025-01-01', [35, 35, 35]))!
    expect(diffDays(p.nextPeriodStart, p.ovulation)).toBe(14)
    expect(p.ovulationRange[0] < p.ovulation && p.ovulation < p.ovulationRange[1]).toBe(true)
  })
})

describe('dayInfo', () => {
  it('reports a late period instead of a negative countdown', () => {
    const d = dayInfo('2025-03-10', mk(['2025-01-01', '2025-01-29']))!
    expect(d.isLate).toBe(true)
  })
  it('ignores periods in the future', () => {
    expect(dayInfo('2025-01-01', mk(['2025-02-01']))).toBeNull()
  })
})

describe('confidenceReasons', () => {
  it('explains default use', () => expect(confidenceReasons(mk(['2025-01-01']))).toEqual(['using-defaults']))
  it('explains variability', () =>
    expect(confidenceReasons(series('2025-01-01', [22, 38, 25, 40]))).toContain('variable-cycles'))
})

describe('irregularities', () => {
  it('flags a long gap as missed/gap, not a cycle', () =>
    expect(irregularities(mk(['2025-01-01', '2025-06-01'])).some((f) => f.kind === 'missed-or-gap')).toBe(true))
})

describe('validatePeriod', () => {
  const ex = [{ id: 'a', startDate: '2025-01-01', endDate: '2025-01-05' }]
  const today = '2025-03-01'
  it('accepts a clean range', () => expect(validatePeriod({ startDate: '2025-02-01', endDate: '2025-02-05' }, ex, undefined, today)).toBeNull())
  it('rejects end before start', () => expect(validatePeriod({ startDate: '2025-02-05', endDate: '2025-02-01' }, ex, undefined, today)).toBe('end-before-start'))
  it('rejects future dates', () => expect(validatePeriod({ startDate: '2025-03-02' }, ex, undefined, today)).toBe('future'))
  it('rejects overlaps', () => expect(validatePeriod({ startDate: '2025-01-04', endDate: '2025-01-08' }, ex, undefined, today)).toBe('overlap'))
  it('rejects a start inside an ongoing record', () => expect(validatePeriod({ startDate: '2025-01-03' }, ex, undefined, today)).toBe('overlap'))
  it('rejects duplicate starts', () => expect(validatePeriod({ startDate: '2025-01-01' }, ex, undefined, today)).toBe('duplicate-start'))
  it('allows editing a record without clashing with itself', () => expect(validatePeriod({ startDate: '2025-01-01', endDate: '2025-01-06' }, ex, 'a', today)).toBeNull())
  it('rejects ranges over 14 days and bad dates', () => {
    expect(validatePeriod({ startDate: '2025-02-01', endDate: '2025-02-20' }, ex, undefined, today)).toBe('too-long')
    expect(validatePeriod({ startDate: '2025-13-40' }, ex, undefined, today)).toBe('bad-date')
  })
})

import { planImport } from '../../data/importer'
describe('planImport', () => {
  let n = 0
  const id = () => `n${n++}`
  const file = {
    app: 'Luna',
    cycles: {
      a: { startDate: '2025-01-01', endDate: '2025-01-05', flow: 'heavy' },
      b: { startDate: '2025-01-03' },            // overlaps a
      c: { startDate: 'nonsense' },
      d: { startDate: '2025-02-01', flow: 'weird' },
    },
    dailyLogs: {
      '2025-01-02': { symptoms: ['cramps', 5], moods: ['calm'], energy: 9, notes: 'ok' },
      '2025-01-03': { symptoms: [], moods: [] },  // already exists
      'bad': {},
    },
  }
  it('accepts valid rows, skips bad/overlapping/existing, never overwrites', () => {
    const p = planImport(file, [], new Set(['2025-01-03']), '2025-03-01', id)
    expect(p.cycles.map((c) => c.startDate)).toEqual(['2025-01-01', '2025-02-01'])
    expect(p.cycles[1].flow).toBeUndefined()
    expect(p.skipped.cycles).toBe(2)
    expect(p.logs).toHaveLength(1)
    expect(p.logs[0].symptoms).toEqual(['cramps'])
    expect(p.logs[0].energy).toBeUndefined()
    expect(p.skipped.logs).toBe(2)
  })
  it('rejects non-Luna files', () => {
    expect(planImport({ hello: 1 }, [], new Set(), '2025-03-01', id).problems).toHaveLength(1)
    expect(planImport('x', [], new Set(), '2025-03-01', id).problems).toHaveLength(1)
  })
})

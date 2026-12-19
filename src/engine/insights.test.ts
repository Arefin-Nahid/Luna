import { describe, expect, it } from 'vitest'
import { addDays } from './dates'
import { preperiodInsights, type LogLite } from './insights'

const periods = [0, 28, 56, 84, 112].map((n) => ({ startDate: addDays('2026-01-01', n) }))
const logsWith = (symptomEvery: number): Record<string, LogLite> => {
  const logs: Record<string, LogLite> = {}
  periods.slice(1).forEach((p, i) => {
    for (let k = 1; k <= 5; k++) {
      const d = addDays(p.startDate, -k)
      logs[d] = { date: d, symptoms: i < symptomEvery && k === 2 ? ['headache'] : [], moods: [] }
    }
  })
  return logs
}

describe('preperiodInsights', () => {
  it('reports a consistently logged symptom', () => {
    const r = preperiodInsights(periods, logsWith(4))
    expect(r).toEqual([{ id: 'headache', kind: 'symptom', supporting: 4, total: 4 }])
  })
  it('stays silent with too little support', () => {
    expect(preperiodInsights(periods, logsWith(2))).toEqual([])
  })
  it('stays silent with too little history', () => {
    expect(preperiodInsights(periods.slice(0, 3), logsWith(4))).toEqual([])
  })
})

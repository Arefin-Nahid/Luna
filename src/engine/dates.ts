// Dates are plain 'YYYY-MM-DD' strings; arithmetic uses UTC day numbers so
// daylight-saving shifts can never change a day count.
export type ISODate = string
const MS = 86_400_000

export const toDayNumber = (d: ISODate): number => {
  const [y, m, day] = d.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, day) / MS)
}
export const fromDayNumber = (n: number): ISODate =>
  new Date(n * MS).toISOString().slice(0, 10)
export const addDays = (d: ISODate, n: number): ISODate => fromDayNumber(toDayNumber(d) + n)
export const diffDays = (a: ISODate, b: ISODate): number => toDayNumber(a) - toDayNumber(b)

/** Today in the device's local timezone (never UTC, which can be off by a day). */
export const todayISO = (): ISODate => {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
export const formatDate = (d: ISODate, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, m - 1, day).toLocaleDateString(undefined, opts)
}

/** Local calendar helpers. Weeks start Monday. Keys are YYYY-MM-DD. */

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

export function toLocalDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function parseLocalDateKey(key: string): Date {
  const parts = key.split('-').map(Number)
  const y = parts[0] ?? 1970
  const m = parts[1] ?? 1
  const d = parts[2] ?? 1
  return new Date(y, m - 1, d, 12, 0, 0, 0)
}

/** Monday of the week containing `date`, as local YYYY-MM-DD. */
export function weekStartMonday(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0)
  const day = d.getDay() // 0 Sun .. 6 Sat
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return toLocalDateKey(d)
}

export function addDays(localDateKey: string, days: number): string {
  const d = parseLocalDateKey(localDateKey)
  d.setDate(d.getDate() + days)
  return toLocalDateKey(d)
}

export function weekDayKeys(weekStartLocal: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStartLocal, i))
}

export function isDateInWeek(localDate: string, weekStartLocal: string): boolean {
  return localDate >= weekStartLocal && localDate <= addDays(weekStartLocal, 6)
}

export function formatWeekLabel(weekStartLocal: string): string {
  const start = parseLocalDateKey(weekStartLocal)
  const end = parseLocalDateKey(addDays(weekStartLocal, 6))
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
  return `${start.toLocaleDateString(undefined, opts)} – ${end.toLocaleDateString(undefined, opts)}`
}

export function formatDisplayDate(localDate: string): string {
  return parseLocalDateKey(localDate).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export function isoNow(): string {
  return new Date().toISOString()
}

/** ISO week-ish number for display (week of year, Monday-based). */
export function weekNumber(weekStartLocal: string): number {
  const d = parseLocalDateKey(weekStartLocal)
  const start = new Date(d.getFullYear(), 0, 1)
  const dayOfYear = Math.floor((d.getTime() - start.getTime()) / 86400000) + 1
  return Math.ceil((dayOfYear + ((start.getDay() + 6) % 7)) / 7)
}

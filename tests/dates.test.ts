import { describe, expect, it } from 'vitest'
import {
  addDays,
  isDateInWeek,
  toLocalDateKey,
  weekStartMonday,
} from '../shared/dates'

describe('weekStartMonday', () => {
  it('returns Monday for mid-week and Sunday', () => {
    // Wednesday 18 Mar 2026 local
    expect(weekStartMonday(new Date(2026, 2, 18, 15, 0, 0))).toBe('2026-03-16')
    // Sunday 22 Mar 2026
    expect(weekStartMonday(new Date(2026, 2, 22, 9, 0, 0))).toBe('2026-03-16')
    // Monday itself
    expect(weekStartMonday(new Date(2026, 2, 16, 0, 30, 0))).toBe('2026-03-16')
  })
})

describe('week boundaries', () => {
  it('includes Mon–Sun and excludes next Monday', () => {
    const start = '2026-03-16'
    expect(isDateInWeek('2026-03-16', start)).toBe(true)
    expect(isDateInWeek('2026-03-22', start)).toBe(true)
    expect(isDateInWeek('2026-03-23', start)).toBe(false)
    expect(addDays(start, 6)).toBe('2026-03-22')
  })
})

describe('toLocalDateKey', () => {
  it('formats local calendar date without UTC shift', () => {
    const d = new Date(2026, 2, 16, 23, 30, 0)
    expect(toLocalDateKey(d)).toBe('2026-03-16')
  })
})

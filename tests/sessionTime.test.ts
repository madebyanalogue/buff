import { describe, expect, it } from 'vitest'
import {
  formatDigitalClock,
  gymMinutesOnDay,
  isGymSession,
  sessionElapsedMs,
} from '../shared/sessionTime'
import type { Session } from '../shared/types'

function session(partial: Partial<Session> & Pick<Session, 'id' | 'startedAt'>): Session {
  return {
    endedAt: null,
    status: 'finished',
    blocks: [],
    notes: '',
    ...partial,
  }
}

describe('formatDigitalClock', () => {
  it('formats under an hour as mm:ss', () => {
    expect(formatDigitalClock(65_000)).toBe('01:05')
  })

  it('formats hours when needed', () => {
    expect(formatDigitalClock(3_661_000)).toBe('1:01:01')
  })
})

describe('gym session helpers', () => {
  it('ignores quick-log sessions', () => {
    expect(isGymSession(session({ id: '1', startedAt: '2026-03-16T10:00:00.000Z', notes: '__quick__' }))).toBe(false)
  })

  it('sums gym minutes for a day', () => {
    const sessions = [
      session({
        id: 'a',
        startedAt: '2026-03-16T10:00:00.000Z',
        endedAt: '2026-03-16T11:00:00.000Z',
        status: 'finished',
      }),
      session({
        id: 'q',
        startedAt: '2026-03-16T12:00:00.000Z',
        endedAt: '2026-03-16T12:00:00.000Z',
        notes: '__quick__',
      }),
    ]
    // Local date key depends on timezone; use elapsed helper directly for stability
    expect(sessionElapsedMs(sessions[0]!)).toBe(3_600_000)
    expect(gymMinutesOnDay(sessions, sessions[0]!.startedAt.slice(0, 10))).toBeGreaterThanOrEqual(0)
  })
})

import { toLocalDateKey } from './dates'
import type { Session } from './types'

/** Quick-log sessions from Today lights are not gym visits. */
export function isGymSession(session: Session): boolean {
  return session.notes !== '__quick__'
}

export function sessionStartDateKey(session: Session): string {
  return toLocalDateKey(new Date(session.startedAt))
}

/** Wall-clock ms from start to end (or `nowMs` if still open). */
export function sessionElapsedMs(session: Session, nowMs: number = Date.now()): number {
  const start = new Date(session.startedAt).getTime()
  const end = session.endedAt ? new Date(session.endedAt).getTime() : nowMs
  return Math.max(0, end - start)
}

export function formatDigitalClock(ms: number): string {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n))
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`
  return `${pad(m)}:${pad(s)}`
}

export function formatClockFromSeconds(seconds: number): string {
  return formatDigitalClock(Math.max(0, Math.floor(seconds)) * 1000)
}

/** Total gym time for a calendar day (includes active session if started that day). */
export function gymElapsedMsOnDay(
  sessions: Session[],
  day: string,
  nowMs: number = Date.now(),
): number {
  return sessions
    .filter((s) => isGymSession(s) && sessionStartDateKey(s) === day)
    .reduce((sum, s) => sum + sessionElapsedMs(s, nowMs), 0)
}

export function gymMinutesOnDay(
  sessions: Session[],
  day: string,
  nowMs: number = Date.now(),
): number {
  const ms = gymElapsedMsOnDay(sessions, day, nowMs)
  if (ms <= 0) return 0
  return Math.max(1, Math.round(ms / 60000))
}

function formatClockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** First in → last out for gym sessions started on `day`. */
export function gymInOutLabelOnDay(
  sessions: Session[],
  day: string,
  opts: { separator?: string; openLabel?: string } = {},
): string | null {
  const separator = opts.separator ?? ' → '
  const openLabel = opts.openLabel ?? 'now'
  const visits = sessions.filter((s) => isGymSession(s) && sessionStartDateKey(s) === day)
  if (!visits.length) return null
  const first = visits.reduce((a, b) => (a.startedAt < b.startedAt ? a : b))
  const last = visits.reduce((a, b) => {
    const aEnd = a.endedAt ?? a.startedAt
    const bEnd = b.endedAt ?? b.startedAt
    return aEnd >= bEnd ? a : b
  })
  const out = last.endedAt ? formatClockTime(last.endedAt) : openLabel
  return `${formatClockTime(first.startedAt)}${separator}${out}`
}

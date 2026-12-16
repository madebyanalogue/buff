import { describe, expect, it } from 'vitest'
import {
  cappedPercent,
  computeSlotProgress,
  computeWeekProgress,
  scaleTargets,
  workingSetsInWeek,
} from '../shared/progress'
import type { ActivityLog, SetLog, Slot, WeekPlan } from '../shared/types'

const curlSlot: Slot = {
  id: 'slot-curl',
  name: 'Elbow flexion',
  category: 'strength',
  targetSets: 4,
  defaultExerciseId: 'ex-db-curl',
  alternativeExerciseIds: ['ex-cable-curl'],
}

const kneeSlot: Slot = {
  id: 'slot-knee',
  name: 'Knee dominant',
  category: 'strength',
  targetSets: 4,
  defaultExerciseId: 'ex-goblet-squat',
  alternativeExerciseIds: [],
}

function set(partial: Partial<SetLog> & Pick<SetLog, 'id' | 'exerciseId' | 'slotId'>): SetLog {
  return {
    sessionId: 's1',
    blockId: 'b1',
    localDate: '2026-03-16',
    timestamp: '2026-03-16T12:00:00.000Z',
    roundIndex: 0,
    reps: 10,
    weightKg: 10,
    weightMode: 'per_dumbbell',
    durationSeconds: null,
    warmup: false,
    difficulty: null,
    notes: '',
    deleted: false,
    track: 'standard',
    ...partial,
  }
}

function plan(partial: Partial<WeekPlan> = {}): WeekPlan {
  return {
    weekStartLocal: '2026-03-16',
    slotTargets: { 'slot-curl': 4, 'slot-knee': 4 },
    cardioMinutes: 60,
    mobilityDays: 5,
    strengthDays: 2,
    boostedSlotTargets: { 'slot-curl': 4, 'slot-knee': 4 },
    boostedCardioMinutes: 90,
    boostedMobilityDays: 7,
    boostedStrengthDays: 3,
    ...partial,
  }
}

describe('cappedPercent', () => {
  it('caps at 100 and handles zero target', () => {
    expect(cappedPercent(5, 4)).toBe(100)
    expect(cappedPercent(2, 4)).toBe(50)
    expect(cappedPercent(3, 0)).toBe(0)
  })
})

describe('acceptance: curls across sessions', () => {
  it('four curl sets reach 100%; fifth does not raise capped score or compensate for missing legs', () => {
    const weekStart = '2026-03-16'
    const logs: SetLog[] = [
      set({ id: '1', exerciseId: 'ex-db-curl', slotId: 'slot-curl', localDate: '2026-03-16' }),
      set({ id: '2', exerciseId: 'ex-db-curl', slotId: 'slot-curl', localDate: '2026-03-16' }),
      set({ id: '3', exerciseId: 'ex-cable-curl', slotId: 'slot-curl', localDate: '2026-03-19' }),
      set({ id: '4', exerciseId: 'ex-cable-curl', slotId: 'slot-curl', localDate: '2026-03-19' }),
      set({ id: '5', exerciseId: 'ex-db-curl', slotId: 'slot-curl', localDate: '2026-03-19' }),
    ]
    const progress = computeWeekProgress({
      weekStartLocal: weekStart,
      slots: [curlSlot, kneeSlot],
      plan: plan({ weekStartLocal: weekStart }),
      setLogs: logs,
      activityLogs: [],
    })
    const curl = progress.slots.find((s) => s.slotId === 'slot-curl')!
    const knee = progress.slots.find((s) => s.slotId === 'slot-knee')!
    expect(curl.completed).toBe(5)
    expect(curl.percent).toBe(100)
    expect(curl.excess).toBe(1)
    expect(knee.percent).toBe(0)
    expect(progress.strengthCoverage).toBe(50)
  })
})

describe('acceptance: superset logging', () => {
  it('three-round superset of two exercises creates six set logs, three per exercise', () => {
    const weekStart = '2026-03-16'
    const logs: SetLog[] = []
    for (let round = 0; round < 3; round++) {
      logs.push(
        set({ id: `a${round}`, exerciseId: 'ex-db-curl', slotId: 'slot-curl', roundIndex: round }),
        set({ id: `b${round}`, exerciseId: 'ex-goblet-squat', slotId: 'slot-knee', roundIndex: round }),
      )
    }
    expect(logs).toHaveLength(6)
    const curl = computeSlotProgress(curlSlot, 4, workingSetsInWeek(logs, weekStart))
    const knee = computeSlotProgress(kneeSlot, 4, workingSetsInWeek(logs, weekStart))
    expect(curl.completed).toBe(3)
    expect(knee.completed).toBe(3)
    expect(curl.contributions['ex-db-curl']).toBe(3)
  })
})

describe('acceptance: alternatives share slot', () => {
  it('switching alternatives credits shared slot once per set', () => {
    const logs = [
      set({ id: '1', exerciseId: 'ex-db-curl', slotId: 'slot-curl' }),
      set({ id: '2', exerciseId: 'ex-cable-curl', slotId: 'slot-curl' }),
    ]
    const progress = computeSlotProgress(curlSlot, 4, logs)
    expect(progress.completed).toBe(2)
    expect(progress.contributions['ex-db-curl']).toBe(1)
    expect(progress.contributions['ex-cable-curl']).toBe(1)
  })
})

describe('warmups and deletes', () => {
  it('excludes warmups and deleted sets', () => {
    const logs = [
      set({ id: '1', exerciseId: 'ex-db-curl', slotId: 'slot-curl' }),
      set({ id: '2', exerciseId: 'ex-db-curl', slotId: 'slot-curl', warmup: true }),
      set({ id: '3', exerciseId: 'ex-db-curl', slotId: 'slot-curl', deleted: true }),
    ]
    const week = workingSetsInWeek(logs, '2026-03-16')
    expect(week).toHaveLength(1)
  })
})

describe('scaleTargets', () => {
  it('halves and rounds up for reduced preset', () => {
    expect(scaleTargets({ a: 4, b: 2, c: 0 }, 'reduced')).toEqual({ a: 2, b: 1, c: 0 })
    expect(scaleTargets({ a: 4 }, 'full')).toEqual({ a: 4 })
  })
})

describe('activity tracking', () => {
  it('sums cardio minutes and unique mobility days', () => {
    const activities: ActivityLog[] = [
      { id: '1', type: 'cardio', localDate: '2026-03-16', durationMinutes: 20, intensity: null, exerciseId: 'ex-walk', notes: '', track: 'standard' },
      { id: '2', type: 'cardio', localDate: '2026-03-17', durationMinutes: 30, intensity: null, exerciseId: 'ex-walk', notes: '', track: 'standard' },
      { id: '3', type: 'mobility', localDate: '2026-03-16', durationMinutes: 8, intensity: null, exerciseId: null, notes: '', track: 'standard' },
      { id: '4', type: 'mobility', localDate: '2026-03-16', durationMinutes: 5, intensity: null, exerciseId: null, notes: '', track: 'standard' },
      { id: '5', type: 'mobility', localDate: '2026-03-18', durationMinutes: 10, intensity: null, exerciseId: null, notes: '', track: 'standard' },
    ]
    const progress = computeWeekProgress({
      weekStartLocal: '2026-03-16',
      slots: [curlSlot],
      plan: plan({ slotTargets: { 'slot-curl': 4 } }),
      setLogs: [],
      activityLogs: activities,
    })
    expect(progress.cardioMinutes).toBe(50)
    expect(progress.mobilityDays).toBe(2)
  })

  it('keeps boosted activities segmented from standard', () => {
    const activities: ActivityLog[] = [
      { id: '1', type: 'cardio', localDate: '2026-03-16', durationMinutes: 20, intensity: null, exerciseId: 'ex-walk', notes: '', track: 'standard' },
      { id: '2', type: 'cardio', localDate: '2026-03-16', durationMinutes: 40, intensity: null, exerciseId: 'ex-walk', notes: '', track: 'boosted' },
    ]
    const logs = [
      set({ id: 's1', exerciseId: 'ex-db-curl', slotId: 'slot-curl', track: 'standard' }),
      set({ id: 'b1', exerciseId: 'ex-db-curl', slotId: 'slot-curl', track: 'boosted' }),
      set({ id: 'b2', exerciseId: 'ex-db-curl', slotId: 'slot-curl', track: 'boosted' }),
    ]
    const weekPlan = plan({ slotTargets: { 'slot-curl': 4 }, boostedSlotTargets: { 'slot-curl': 4 } })
    const standard = computeWeekProgress({
      weekStartLocal: '2026-03-16',
      slots: [curlSlot],
      plan: weekPlan,
      setLogs: logs,
      activityLogs: activities,
      track: 'standard',
    })
    const boosted = computeWeekProgress({
      weekStartLocal: '2026-03-16',
      slots: [curlSlot],
      plan: weekPlan,
      setLogs: logs,
      activityLogs: activities,
      track: 'boosted',
    })
    expect(standard.cardioMinutes).toBe(20)
    expect(boosted.cardioMinutes).toBe(40)
    expect(standard.slots[0]?.completed).toBe(1)
    expect(boosted.slots[0]?.completed).toBe(2)
  })
})

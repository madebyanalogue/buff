import { isDateInWeek } from './dates'
import type {
  ActivityLog,
  SetLog,
  Slot,
  SlotCategory,
  SlotProgress,
  WeekPlan,
  WeekProgress,
} from './types'

export function cappedPercent(completed: number, target: number): number {
  if (target <= 0) return 0
  return Math.min(100, (completed / target) * 100)
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

export function workingSetsInWeek(
  logs: SetLog[],
  weekStartLocal: string,
): SetLog[] {
  return logs.filter(
    (l) =>
      !l.deleted &&
      !l.warmup &&
      isDateInWeek(l.localDate, weekStartLocal),
  )
}

export function computeSlotProgress(
  slot: Slot,
  target: number,
  weekLogs: SetLog[],
): SlotProgress {
  const slotLogs = weekLogs.filter((l) => l.slotId === slot.id)
  const contributions: Record<string, number> = {}
  for (const log of slotLogs) {
    contributions[log.exerciseId] = (contributions[log.exerciseId] ?? 0) + 1
  }
  const completed = slotLogs.length
  const excess = target > 0 ? Math.max(0, completed - target) : completed
  return {
    slotId: slot.id,
    completed,
    target,
    excess,
    percent: cappedPercent(completed, target),
    contributions,
  }
}

const STRENGTH_CATEGORIES: SlotCategory[] = ['strength', 'core', 'carry']

export function computeWeekProgress(input: {
  weekStartLocal: string
  slots: Slot[]
  plan: WeekPlan
  setLogs: SetLog[]
  activityLogs: ActivityLog[]
}): WeekProgress {
  const { weekStartLocal, slots, plan, setLogs, activityLogs } = input
  const weekLogs = workingSetsInWeek(setLogs, weekStartLocal)

  const slotProgress = slots.map((slot) => {
    const target = plan.slotTargets[slot.id] ?? slot.targetSets
    return computeSlotProgress(slot, target, weekLogs)
  })

  const byCategory = new Map<string, number[]>()
  for (const slot of slots) {
    const progress = slotProgress.find((p) => p.slotId === slot.id)!
    const target = plan.slotTargets[slot.id] ?? slot.targetSets
    if (target <= 0) continue
    const list = byCategory.get(slot.category) ?? []
    list.push(progress.percent)
    byCategory.set(slot.category, list)
  }

  const categoryScores: Record<string, number> = {}
  for (const [cat, scores] of byCategory) {
    categoryScores[cat] = mean(scores)
  }

  const strengthScores = STRENGTH_CATEGORIES
    .map((c) => categoryScores[c])
    .filter((v): v is number => typeof v === 'number')
  const strengthCoverage = mean(strengthScores)

  const weekActivities = activityLogs.filter((a) =>
    isDateInWeek(a.localDate, weekStartLocal),
  )
  const cardioMinutes = weekActivities
    .filter((a) => a.type === 'cardio')
    .reduce((sum, a) => sum + a.durationMinutes, 0)

  const mobilityDays = new Set(
    weekActivities.filter((a) => a.type === 'mobility').map((a) => a.localDate),
  ).size

  const strengthDays = new Set(weekLogs.map((l) => l.localDate)).size

  return {
    weekStartLocal,
    slots: slotProgress,
    categoryScores,
    strengthCoverage,
    cardioMinutes,
    cardioTarget: plan.cardioMinutes,
    mobilityDays,
    mobilityTarget: plan.mobilityDays,
    strengthDays,
    strengthDaysTarget: plan.strengthDays,
  }
}

export function remainingSetsForSlot(
  progress: SlotProgress | undefined,
): number {
  if (!progress || progress.target <= 0) return 0
  return Math.max(0, progress.target - progress.completed)
}

export function scaleTargets(
  targets: Record<string, number>,
  preset: 'reduced' | 'full',
): Record<string, number> {
  if (preset === 'full') return { ...targets }
  const scaled: Record<string, number> = {}
  for (const [id, n] of Object.entries(targets)) {
    scaled[id] = n <= 0 ? 0 : Math.ceil(n / 2)
  }
  return scaled
}

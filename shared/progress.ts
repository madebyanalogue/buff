import { isDateInWeek } from './dates'
import type {
  ActivityLog,
  ProgressTrack,
  SetLog,
  Slot,
  SlotCategory,
  SlotProgress,
  WeekPlan,
  WeekProgress,
} from './types'
import { DEFAULT_PROGRAMME_ID } from './programmes'
import { BOOSTED_WEEK, logTrack } from './types'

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
  track: ProgressTrack = 'standard',
): SetLog[] {
  return logs.filter(
    (l) =>
      !l.deleted &&
      !l.warmup &&
      logTrack(l) === track &&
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

export function planForTrack(plan: WeekPlan, track: ProgressTrack): Pick<
  WeekPlan,
  'slotTargets' | 'cardioMinutes' | 'mobilityDays' | 'strengthDays'
> {
  if (track === 'boosted') {
    return {
      slotTargets: plan.boostedSlotTargets,
      cardioMinutes: plan.boostedCardioMinutes,
      mobilityDays: plan.boostedMobilityDays,
      strengthDays: plan.boostedStrengthDays,
    }
  }
  return {
    slotTargets: plan.slotTargets,
    cardioMinutes: plan.cardioMinutes,
    mobilityDays: plan.mobilityDays,
    strengthDays: plan.strengthDays,
  }
}

export function computeWeekProgress(input: {
  weekStartLocal: string
  slots: Slot[]
  plan: WeekPlan
  setLogs: SetLog[]
  activityLogs: ActivityLog[]
  track?: ProgressTrack
}): WeekProgress {
  const track = input.track ?? 'standard'
  const { weekStartLocal, slots, plan, setLogs, activityLogs } = input
  const targets = planForTrack(plan, track)
  const weekLogs = workingSetsInWeek(setLogs, weekStartLocal, track)

  const slotProgress = slots.map((slot) => {
    const target = targets.slotTargets[slot.id] ?? (track === 'boosted' ? slot.targetSets : 0)
    return computeSlotProgress(slot, target, weekLogs)
  })

  const byCategory = new Map<string, number[]>()
  for (const slot of slots) {
    const progress = slotProgress.find((p) => p.slotId === slot.id)!
    const target = targets.slotTargets[slot.id] ?? (track === 'boosted' ? slot.targetSets : 0)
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

  const weekActivities = activityLogs.filter(
    (a) => logTrack(a) === track && isDateInWeek(a.localDate, weekStartLocal),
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
    cardioTarget: targets.cardioMinutes,
    mobilityDays,
    mobilityTarget: targets.mobilityDays,
    strengthDays,
    strengthDaysTarget: targets.strengthDays,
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

export function defaultBoostedSlotTargets(slots: Slot[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const slot of slots) out[slot.id] = slot.targetSets
  return out
}

/** Fill missing boosted fields + programme on older week plans. */
export function withBoostedPlanDefaults(plan: WeekPlan, slots: Slot[]): WeekPlan {
  const programmeId = plan.programmeId ?? plan.systemId ?? DEFAULT_PROGRAMME_ID
  return {
    ...plan,
    boostedSlotTargets: plan.boostedSlotTargets ?? defaultBoostedSlotTargets(slots),
    boostedCardioMinutes: plan.boostedCardioMinutes ?? BOOSTED_WEEK.cardioMinutes,
    boostedMobilityDays: plan.boostedMobilityDays ?? BOOSTED_WEEK.mobilityDays,
    boostedStrengthDays: plan.boostedStrengthDays ?? BOOSTED_WEEK.strengthDays,
    programmeId,
    systemId: programmeId,
  }
}

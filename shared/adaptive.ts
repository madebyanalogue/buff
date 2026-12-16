import type {
  Exercise,
  Programme,
  ProgrammeRequirement,
  ProgrammeUpdateSummary,
  ResolvedAllocation,
  SetLog,
  Slot,
  WeekPlan,
} from './types'
import { logTrack } from './types'
import { isDateInWeek } from './dates'

/** Effective enabled state: explicit override wins, else tier + global extended library. */
export function effectiveExerciseEnabled(
  exercise: Exercise,
  extendedLibrary: boolean,
): boolean {
  if (exercise.enabledOverride != null) return exercise.enabledOverride
  if (exercise.tier === 'extended') return extendedLibrary
  return true
}

export function applyEffectiveEnabled(
  exercise: Exercise,
  extendedLibrary: boolean,
): Exercise {
  return {
    ...exercise,
    enabled: effectiveExerciseEnabled(exercise, extendedLibrary),
  }
}

/** Default ranked alternatives when a requirement does not list its own. */
export const DEFAULT_ALTERNATIVES: Record<string, string[]> = {
  'ex-goblet-squat': ['ex-leg-press', 'ex-step-up', 'ex-sit-to-stand', 'ex-box-squat'],
  'ex-split-squat': ['ex-leg-press', 'ex-step-up', 'ex-goblet-squat'],
  'ex-reverse-lunge': ['ex-step-up', 'ex-leg-press', 'ex-goblet-squat'],
  'ex-box-squat': ['ex-goblet-squat', 'ex-sit-to-stand', 'ex-leg-press'],
  'ex-landmine-press': ['ex-machine-shoulder-press'],
  'ex-sa-cable-row': ['ex-seated-cable-row', 'ex-chest-supported-row', 'ex-machine-row'],
  'ex-assisted-pullup': ['ex-lat-pulldown', 'ex-neutral-lat-pulldown'],
  'ex-neutral-lat-pulldown': ['ex-lat-pulldown'],
  'ex-rdl': ['ex-glute-bridge', 'ex-seated-ham-curl'],
  'ex-pallof': ['ex-dead-bug', 'ex-bird-dog'],
  'ex-suitcase-carry': ['ex-farmers-carry'],
  'ex-sl-reach': ['ex-single-leg-balance', 'ex-tandem-stance'],
  'ex-face-pull': ['ex-chest-supported-row'],
  'ex-incline-db-press': ['ex-machine-chest-press', 'ex-db-bench', 'ex-incline-pushup'],
  'ex-hammer-curl': ['ex-db-curl', 'ex-cable-curl'],
  'ex-rope-tricep': ['ex-tricep-pushdown'],
  'ex-front-plank-mod': ['ex-dead-bug', 'ex-bird-dog'],
  'ex-side-plank': ['ex-pallof', 'ex-dead-bug'],
  'ex-tandem-stance': ['ex-single-leg-balance'],
  'ex-9090': ['ex-hip-flexor', 'ex-cat-cow'],
  'ex-ankle-mob': ['ex-cat-cow'],
}

function candidatesFor(req: ProgrammeRequirement): string[] {
  const extras = DEFAULT_ALTERNATIVES[req.preferredExerciseId] ?? []
  const seen = new Set<string>()
  const out: string[] = []
  for (const id of [req.preferredExerciseId, ...req.alternativeExerciseIds, ...extras]) {
    if (seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

function weekLogsForSlot(
  logs: SetLog[],
  slotId: string,
  weekStart: string,
): SetLog[] {
  return logs.filter(
    (l) =>
      !l.deleted
      && !l.warmup
      && logTrack(l) === 'standard'
      && l.slotId === slotId
      && isDateInWeek(l.localDate, weekStart),
  )
}

/**
 * Resolve programme requirements against the effective enabled library.
 * Completed work is credited once per requirement (by requirementId, else compatible slot logs).
 * Remaining dose is assigned to the first enabled preferred/alternative.
 */
export function resolveProgrammeAllocations(input: {
  programme: Programme
  exercises: Exercise[]
  extendedLibrary: boolean
  setLogs: SetLog[]
  weekStart: string
  previous?: Record<string, ResolvedAllocation> | null
}): {
  allocations: Record<string, ResolvedAllocation>
  slotTargets: Record<string, number>
  slotDefaults: Record<string, string>
  summary: ProgrammeUpdateSummary
} {
  const requirements = input.programme.requirements ?? []
  const byId = Object.fromEntries(input.exercises.map((e) => [e.id, e]))
  const enabled = (id: string) => {
    const ex = byId[id]
    return !!ex && effectiveExerciseEnabled(ex, input.extendedLibrary)
  }

  const allocations: Record<string, ResolvedAllocation> = {}
  const slotTargets: Record<string, number> = {}
  const slotDefaults: Record<string, string> = {}
  const replaced: ProgrammeUpdateSummary['replaced'] = []
  const missing: ProgrammeUpdateSummary['missing'] = []

  // Soft credit pool per slot for legacy logs without requirementId
  const slotCreditUsed: Record<string, number> = {}

  for (const req of requirements) {
    const candidates = candidatesFor(req)
    const logs = weekLogsForSlot(input.setLogs, req.slotId, input.weekStart)

    let completed = logs.filter((l) => l.requirementId === req.id).length
    if (completed === 0) {
      // Legacy / soft credit: count logs on candidate exercises not already tagged,
      // consuming from a shared slot pool so we never double-count.
      const used = slotCreditUsed[req.slotId] ?? 0
      const soft = logs.filter(
        (l) => !l.requirementId && candidates.includes(l.exerciseId),
      ).length
      const available = Math.max(0, soft - used)
      const take = Math.min(req.sets, available)
      completed = take
      slotCreditUsed[req.slotId] = used + take
    }

    completed = Math.min(req.sets, completed)
    const remaining = Math.max(0, req.sets - completed)

    const pick = candidates.find((id) => enabled(id)) ?? null
    if (remaining > 0 && !pick) {
      missing.push({
        requirementId: req.id,
        preferredExerciseId: req.preferredExerciseId,
        sets: remaining,
        slotId: req.slotId,
      })
    }

    const exerciseId = pick ?? req.preferredExerciseId
    if (pick && pick !== req.preferredExerciseId && remaining > 0) {
      replaced.push({
        requirementId: req.id,
        fromExerciseId: req.preferredExerciseId,
        toExerciseId: pick,
        sets: remaining,
      })
    }

    allocations[req.id] = {
      requirementId: req.id,
      exerciseId,
      targetSets: req.sets,
      completedSets: completed,
      remainingSets: remaining,
      unmet: remaining > 0 && !pick,
    }

    slotTargets[req.slotId] = (slotTargets[req.slotId] ?? 0) + req.sets
    if (!slotDefaults[req.slotId] && pick) {
      slotDefaults[req.slotId] = pick
    } else if (!slotDefaults[req.slotId] && remaining > 0 && pick) {
      slotDefaults[req.slotId] = pick
    }
    // Prefer the exercise that still has remaining work for the slot default
    if (pick && remaining > 0) {
      slotDefaults[req.slotId] = pick
    }
  }

  // Also surface previous → new diffs when re-resolving
  if (input.previous) {
    for (const [id, next] of Object.entries(allocations)) {
      const prev = input.previous[id]
      if (prev && prev.exerciseId !== next.exerciseId && next.remainingSets > 0) {
        if (!replaced.some((r) => r.requirementId === id)) {
          replaced.push({
            requirementId: id,
            fromExerciseId: prev.exerciseId,
            toExerciseId: next.exerciseId,
            sets: next.remainingSets,
          })
        }
      }
    }
  }

  return {
    allocations,
    slotTargets,
    slotDefaults,
    summary: {
      replaced,
      missing,
      coverageMaintained: missing.length === 0,
      at: new Date().toISOString(),
    },
  }
}

/** Build flat slotTargets covering all slots (missing → 0). */
export function slotTargetsFromResolved(
  slots: Slot[],
  resolvedTargets: Record<string, number>,
): Record<string, number> {
  const out: Record<string, number> = {}
  for (const slot of slots) {
    out[slot.id] = resolvedTargets[slot.id] ?? 0
  }
  return out
}

export function applyResolvedToPlan(
  plan: WeekPlan,
  slots: Slot[],
  resolved: ReturnType<typeof resolveProgrammeAllocations>,
): WeekPlan {
  return {
    ...plan,
    slotTargets: slotTargetsFromResolved(slots, resolved.slotTargets),
    requirementAllocations: resolved.allocations,
    lastProgrammeUpdate: resolved.summary,
  }
}

import { CATEGORY_COLOR } from './categories'
import type { Exercise, Programme, ProgrammeRequirement, Slot, WeekPlan } from './types'

export const DEFAULT_PROGRAMME_ID = 'prog-a'

/** Built-in rotation order: BASE → RANGE → LOAD → FLOW. */
export const PROGRAMME_ROTATION_IDS = ['prog-a', 'prog-b', 'prog-c', 'prog-d'] as const

function req(
  id: string,
  slotId: string,
  preferredExerciseId: string,
  sets: number,
  alternativeExerciseIds: string[] = [],
): ProgrammeRequirement {
  return { id, slotId, preferredExerciseId, sets, alternativeExerciseIds }
}

/**
 * Four complementary weekly programmes (P01–P04).
 * IDs stay prog-a…d so existing week plans keep working.
 * `requirements` drive adaptive allocation; `slotTargets` are the summed template dose.
 */
export const PROGRAMMES: Programme[] = [
  {
    id: 'prog-a',
    code: 'P01',
    name: 'BASE',
    focus: 'Foundational strength & control',
    description:
      'Foundational strength and movement control. Major patterns covered with supported machines and simple free-weight options. Starting point for most weeks.',
    color: CATEGORY_COLOR.strength,
    order: 0,
    exerciseIds: [
      'ex-goblet-squat',
      'ex-glute-bridge',
      'ex-seated-ham-curl',
      'ex-machine-chest-press',
      'ex-chest-supported-row',
      'ex-lat-pulldown',
      'ex-machine-shoulder-press',
      'ex-db-curl',
      'ex-tricep-pushdown',
      'ex-dead-bug',
      'ex-bird-dog',
      'ex-farmers-carry',
      'ex-single-leg-balance',
      'ex-cat-cow',
      'ex-hip-flexor',
      'ex-wall-slides',
      'ex-walk',
    ],
    requirements: [
      req('p01-knee', 'slot-knee', 'ex-goblet-squat', 4, ['ex-leg-press', 'ex-step-up', 'ex-sit-to-stand']),
      req('p01-hip', 'slot-hip-ext', 'ex-glute-bridge', 4, ['ex-hip-thrust']),
      req('p01-ham', 'slot-ham', 'ex-seated-ham-curl', 2, ['ex-lying-ham-curl']),
      req('p01-hpush', 'slot-h-push', 'ex-machine-chest-press', 4, ['ex-db-bench', 'ex-incline-pushup']),
      req('p01-hpull', 'slot-h-pull', 'ex-chest-supported-row', 4, ['ex-seated-cable-row', 'ex-machine-row']),
      req('p01-vpull', 'slot-v-pull', 'ex-lat-pulldown', 4, ['ex-neutral-lat-pulldown', 'ex-assisted-pullup']),
      req('p01-vpush', 'slot-v-push', 'ex-machine-shoulder-press', 2, ['ex-landmine-press']),
      req('p01-curl', 'slot-curl', 'ex-db-curl', 2, ['ex-hammer-curl', 'ex-cable-curl']),
      req('p01-tricep', 'slot-tricep', 'ex-tricep-pushdown', 2, ['ex-rope-tricep']),
      req('p01-core-a', 'slot-core-ctrl', 'ex-dead-bug', 2, ['ex-bird-dog', 'ex-front-plank-mod']),
      req('p01-core-b', 'slot-core-ctrl', 'ex-bird-dog', 2, ['ex-dead-bug', 'ex-front-plank-mod']),
      req('p01-carry', 'slot-carry', 'ex-farmers-carry', 2, ['ex-suitcase-carry']),
      req('p01-balance', 'slot-balance', 'ex-single-leg-balance', 2, ['ex-tandem-stance', 'ex-sl-reach']),
    ],
    slotTargets: {
      'slot-knee': 4,
      'slot-hip-ext': 4,
      'slot-ham': 2,
      'slot-h-push': 4,
      'slot-h-pull': 4,
      'slot-v-pull': 4,
      'slot-v-push': 2,
      'slot-curl': 2,
      'slot-tricep': 2,
      'slot-core-ctrl': 4,
      'slot-carry': 2,
      'slot-balance': 2,
    },
    cardioMinutes: 90,
    mobilityDays: 5,
    strengthDays: 2,
  },
  {
    id: 'prog-b',
    code: 'P02',
    name: 'RANGE',
    focus: 'Unilateral strength, mobility & balance',
    description:
      'Unilateral strength, mobility and balance. Split squats, step-ups and single-arm rows with anti-rotation core and reach work.',
    /** Vivid green — saturated but dark enough for white text (≈3.2:1) */
    color: '#00A651',
    order: 1,
    exerciseIds: [
      'ex-split-squat',
      'ex-step-up',
      'ex-glute-bridge',
      'ex-seated-ham-curl',
      'ex-incline-db-press',
      'ex-sa-cable-row',
      'ex-neutral-lat-pulldown',
      'ex-landmine-press',
      'ex-hammer-curl',
      'ex-rope-tricep',
      'ex-pallof',
      'ex-side-plank',
      'ex-suitcase-carry',
      'ex-sl-reach',
      'ex-cat-cow',
      'ex-thoracic-rot',
      'ex-9090',
      'ex-ankle-mob',
      'ex-walk',
      'ex-cycle',
    ],
    requirements: [
      req('p02-knee-a', 'slot-knee', 'ex-split-squat', 4, ['ex-leg-press', 'ex-step-up', 'ex-goblet-squat']),
      req('p02-knee-b', 'slot-knee', 'ex-step-up', 2, ['ex-leg-press', 'ex-goblet-squat']),
      req('p02-hip', 'slot-hip-ext', 'ex-glute-bridge', 4, ['ex-hip-thrust']),
      req('p02-ham', 'slot-ham', 'ex-seated-ham-curl', 2, ['ex-lying-ham-curl']),
      req('p02-hpush', 'slot-h-push', 'ex-incline-db-press', 4, ['ex-machine-chest-press', 'ex-incline-pushup', 'ex-db-bench']),
      req('p02-hpull', 'slot-h-pull', 'ex-sa-cable-row', 4, ['ex-seated-cable-row', 'ex-chest-supported-row', 'ex-machine-row']),
      req('p02-vpull', 'slot-v-pull', 'ex-neutral-lat-pulldown', 4, ['ex-lat-pulldown', 'ex-assisted-pullup']),
      req('p02-vpush', 'slot-v-push', 'ex-landmine-press', 2, ['ex-machine-shoulder-press']),
      req('p02-curl', 'slot-curl', 'ex-hammer-curl', 2, ['ex-db-curl', 'ex-cable-curl']),
      req('p02-tricep', 'slot-tricep', 'ex-rope-tricep', 2, ['ex-tricep-pushdown']),
      req('p02-antirot-a', 'slot-anti-rot', 'ex-pallof', 2, ['ex-dead-bug', 'ex-side-plank']),
      req('p02-antirot-b', 'slot-anti-rot', 'ex-side-plank', 2, ['ex-pallof', 'ex-dead-bug']),
      req('p02-carry', 'slot-carry', 'ex-suitcase-carry', 2, ['ex-farmers-carry']),
      req('p02-balance', 'slot-balance', 'ex-sl-reach', 2, ['ex-single-leg-balance', 'ex-tandem-stance']),
    ],
    slotTargets: {
      'slot-knee': 6,
      'slot-hip-ext': 4,
      'slot-ham': 2,
      'slot-h-push': 4,
      'slot-h-pull': 4,
      'slot-v-pull': 4,
      'slot-v-push': 2,
      'slot-curl': 2,
      'slot-tricep': 2,
      'slot-anti-rot': 4,
      'slot-carry': 2,
      'slot-balance': 2,
    },
    cardioMinutes: 100,
    mobilityDays: 5,
    strengthDays: 2,
  },
  {
    id: 'prog-c',
    code: 'P03',
    name: 'LOAD',
    focus: 'Controlled resistance',
    description:
      'Controlled resistance — denser machine and free-weight patterns without chasing maximal loads. Romanian deadlifts stay optional.',
    /** Bold orange — distinct from BASE red and FLOW blue, high contrast with white text */
    color: '#EA580C',
    order: 2,
    exerciseIds: [
      'ex-leg-press',
      'ex-hip-thrust',
      'ex-seated-ham-curl',
      'ex-calf-raise',
      'ex-db-bench',
      'ex-seated-cable-row',
      'ex-lat-pulldown',
      'ex-machine-shoulder-press',
      'ex-cable-curl',
      'ex-tricep-pushdown',
      'ex-face-pull',
      'ex-dead-bug',
      'ex-pallof',
      'ex-farmers-carry',
      'ex-cat-cow',
      'ex-hip-flexor',
      'ex-wall-slides',
      'ex-walk',
      'ex-rdl',
    ],
    requirements: [
      req('p03-knee', 'slot-knee', 'ex-leg-press', 4, ['ex-goblet-squat', 'ex-box-squat']),
      req('p03-hip', 'slot-hip-ext', 'ex-hip-thrust', 4, ['ex-glute-bridge']),
      req('p03-ham', 'slot-ham', 'ex-seated-ham-curl', 2, ['ex-lying-ham-curl']),
      req('p03-calf', 'slot-calf', 'ex-calf-raise', 2, []),
      req('p03-hpush', 'slot-h-push', 'ex-db-bench', 4, ['ex-machine-chest-press', 'ex-incline-db-press']),
      req('p03-hpull', 'slot-h-pull', 'ex-seated-cable-row', 4, ['ex-chest-supported-row', 'ex-machine-row']),
      req('p03-vpull', 'slot-v-pull', 'ex-lat-pulldown', 4, ['ex-neutral-lat-pulldown', 'ex-assisted-pullup']),
      req('p03-vpush', 'slot-v-push', 'ex-machine-shoulder-press', 2, ['ex-landmine-press']),
      req('p03-curl', 'slot-curl', 'ex-cable-curl', 2, ['ex-db-curl', 'ex-hammer-curl']),
      req('p03-tricep', 'slot-tricep', 'ex-tricep-pushdown', 2, ['ex-rope-tricep']),
      req('p03-scap', 'slot-scap', 'ex-face-pull', 2, ['ex-chest-supported-row']),
      req('p03-core', 'slot-core-ctrl', 'ex-dead-bug', 2, ['ex-bird-dog', 'ex-front-plank-mod']),
      req('p03-antirot', 'slot-anti-rot', 'ex-pallof', 2, ['ex-dead-bug', 'ex-side-plank']),
      req('p03-carry', 'slot-carry', 'ex-farmers-carry', 2, ['ex-suitcase-carry']),
    ],
    slotTargets: {
      'slot-knee': 4,
      'slot-hip-ext': 4,
      'slot-ham': 2,
      'slot-calf': 2,
      'slot-h-push': 4,
      'slot-h-pull': 4,
      'slot-v-pull': 4,
      'slot-v-push': 2,
      'slot-curl': 2,
      'slot-tricep': 2,
      'slot-scap': 2,
      'slot-core-ctrl': 2,
      'slot-anti-rot': 2,
      'slot-carry': 2,
    },
    cardioMinutes: 90,
    mobilityDays: 5,
    strengthDays: 3,
  },
  {
    id: 'prog-d',
    code: 'P04',
    name: 'FLOW',
    focus: 'Functional movement & coordination',
    description:
      'Functional movement, endurance and coordination. Box squat, lunges, incline push-ups and carries — controlled, not rushed.',
    /** Darker vibrant blue so white card text reads (≈5.8:1). */
    color: '#1F5BE0',
    order: 3,
    exerciseIds: [
      'ex-box-squat',
      'ex-reverse-lunge',
      'ex-glute-bridge',
      'ex-seated-ham-curl',
      'ex-incline-pushup',
      'ex-machine-row',
      'ex-neutral-lat-pulldown',
      'ex-landmine-press',
      'ex-hammer-curl',
      'ex-rope-tricep',
      'ex-bird-dog',
      'ex-front-plank-mod',
      'ex-suitcase-carry',
      'ex-tandem-stance',
      'ex-cat-cow',
      'ex-thoracic-rot',
      'ex-chest-stretch',
      'ex-walk',
      'ex-cycle',
      'ex-elliptical',
    ],
    requirements: [
      req('p04-knee-a', 'slot-knee', 'ex-box-squat', 4, ['ex-goblet-squat', 'ex-leg-press', 'ex-sit-to-stand']),
      req('p04-knee-b', 'slot-knee', 'ex-reverse-lunge', 2, ['ex-step-up', 'ex-leg-press', 'ex-split-squat']),
      req('p04-hip', 'slot-hip-ext', 'ex-glute-bridge', 4, ['ex-hip-thrust']),
      req('p04-ham', 'slot-ham', 'ex-seated-ham-curl', 2, ['ex-lying-ham-curl']),
      req('p04-hpush', 'slot-h-push', 'ex-incline-pushup', 4, ['ex-machine-chest-press', 'ex-incline-db-press']),
      req('p04-hpull', 'slot-h-pull', 'ex-machine-row', 4, ['ex-chest-supported-row', 'ex-seated-cable-row']),
      req('p04-vpull', 'slot-v-pull', 'ex-neutral-lat-pulldown', 4, ['ex-lat-pulldown', 'ex-assisted-pullup']),
      req('p04-vpush', 'slot-v-push', 'ex-landmine-press', 2, ['ex-machine-shoulder-press']),
      req('p04-curl', 'slot-curl', 'ex-hammer-curl', 2, ['ex-db-curl', 'ex-cable-curl']),
      req('p04-tricep', 'slot-tricep', 'ex-rope-tricep', 2, ['ex-tricep-pushdown']),
      req('p04-core-a', 'slot-core-ctrl', 'ex-bird-dog', 2, ['ex-dead-bug', 'ex-front-plank-mod']),
      req('p04-core-b', 'slot-core-ctrl', 'ex-front-plank-mod', 2, ['ex-dead-bug', 'ex-bird-dog']),
      req('p04-carry', 'slot-carry', 'ex-suitcase-carry', 2, ['ex-farmers-carry']),
      req('p04-balance', 'slot-balance', 'ex-tandem-stance', 2, ['ex-single-leg-balance', 'ex-sl-reach']),
    ],
    slotTargets: {
      'slot-knee': 6,
      'slot-hip-ext': 4,
      'slot-ham': 2,
      'slot-h-push': 4,
      'slot-h-pull': 4,
      'slot-v-pull': 4,
      'slot-v-push': 2,
      'slot-curl': 2,
      'slot-tricep': 2,
      'slot-core-ctrl': 4,
      'slot-carry': 2,
      'slot-balance': 2,
    },
    cardioMinutes: 120,
    mobilityDays: 5,
    strengthDays: 2,
  },
]

export const PROGRAMME_BY_ID: Record<string, Programme> = Object.fromEntries(
  PROGRAMMES.map((p) => [p.id, p]),
)

export function listProgrammes(custom: Programme[] = []): Programme[] {
  return [...PROGRAMMES, ...custom].sort((a, b) => a.order - b.order)
}

export function getProgramme(id: string | null | undefined, custom: Programme[] = []): Programme {
  if (id) {
    const fromCustom = custom.find((p) => p.id === id)
    if (fromCustom) return fromCustom
    const builtIn = PROGRAMME_BY_ID[id]
    if (builtIn) return builtIn
  }
  return PROGRAMME_BY_ID[DEFAULT_PROGRAMME_ID]!
}

export function exerciseInProgramme(exercise: Exercise, programme: Programme): boolean {
  return programme.exerciseIds.includes(exercise.id)
}

export function filterExercisesForProgramme(
  exercises: Exercise[],
  programmeId: string | null | undefined,
  custom: Programme[] = [],
): Exercise[] {
  const programme = getProgramme(programmeId, custom)
  const set = new Set(programme.exerciseIds)
  return exercises.filter((e) => set.has(e.id))
}

/** Slots that have a positive target in this programme. */
export function filterSlotsForProgramme(
  slots: Slot[],
  programmeId: string | null | undefined,
  custom: Programme[] = [],
): Slot[] {
  const programme = getProgramme(programmeId, custom)
  return slots.filter((s) => (programme.slotTargets[s.id] ?? 0) > 0)
}

/**
 * Preferred exercise for a slot within a programme (first matching exerciseId).
 * Falls back to the slot default when the programme has no pick for that slot.
 */
export function programmeExerciseForSlot(
  programme: Programme,
  slot: Slot,
  exercises: Exercise[],
): Exercise | null {
  const byId = Object.fromEntries(exercises.map((e) => [e.id, e]))
  for (const id of programme.exerciseIds) {
    const ex = byId[id]
    if (ex?.slotId === slot.id) return ex
  }
  return byId[slot.defaultExerciseId] ?? null
}

/** Build slot targets from selected exercises (uses each exercise’s slot). */
export function slotTargetsFromExercises(
  exerciseIds: string[],
  exercises: Exercise[],
  slots: Slot[],
  setsPerSlot = 2,
): Record<string, number> {
  const byId = Object.fromEntries(exercises.map((e) => [e.id, e]))
  const out: Record<string, number> = {}
  for (const slot of slots) out[slot.id] = 0
  for (const id of exerciseIds) {
    const slotId = byId[id]?.slotId
    if (!slotId || !(slotId in out)) continue
    out[slotId] = (out[slotId] ?? 0) + setsPerSlot
  }
  return out
}

/** Short hardware-style label: P01, P02, or custom first letter. */
export function programmeShortLabel(programme: Programme | string) {
  if (typeof programme === 'string') {
    const builtIn = PROGRAMME_BY_ID[programme]
    if (builtIn?.code) return builtIn.code
    const match = programme.match(/\b([A-Z])\b/i)
    if (match?.[1]) return match[1].toUpperCase()
    const letter = programme.replace(/^programme\s+/i, '').trim().charAt(0)
    return letter ? letter.toUpperCase() : '?'
  }
  if (programme.code) return programme.code
  if (programme.custom) {
    const letter = programme.name.trim().charAt(0)
    return letter ? letter.toUpperCase() : '?'
  }
  return programmeShortLabel(programme.id)
}

export function programmeWeeklySets(programme: Programme): number {
  return Object.values(programme.slotTargets).reduce((sum, n) => sum + Math.max(0, n), 0)
}

/** Next programme in BASE → RANGE → LOAD → FLOW (custom programmes excluded). */
export function nextProgrammeInRotation(currentId: string | null | undefined): string {
  const idx = PROGRAMME_ROTATION_IDS.indexOf(
    (currentId ?? DEFAULT_PROGRAMME_ID) as (typeof PROGRAMME_ROTATION_IDS)[number],
  )
  if (idx < 0) return DEFAULT_PROGRAMME_ID
  return PROGRAMME_ROTATION_IDS[(idx + 1) % PROGRAMME_ROTATION_IDS.length]!
}

/** Build week slot targets from a programme (slots not listed → 0). */
export function slotTargetsForProgramme(programme: Programme, slots: Slot[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const slot of slots) {
    out[slot.id] = programme.slotTargets[slot.id] ?? 0
  }
  return out
}

export function applyProgrammeToPlan(plan: WeekPlan, programme: Programme, slots: Slot[]): WeekPlan {
  return {
    ...plan,
    programmeId: programme.id,
    systemId: programme.id,
    slotTargets: slotTargetsForProgramme(programme, slots),
    cardioMinutes: programme.cardioMinutes ?? plan.cardioMinutes,
    mobilityDays: programme.mobilityDays ?? plan.mobilityDays,
    strengthDays: programme.strengthDays ?? plan.strengthDays,
  }
}

export function programmeAccent(programmeId: string | null | undefined, custom: Programme[] = []): string {
  return getProgramme(programmeId, custom).color
}

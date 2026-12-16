import { CATEGORY_COLOR } from './categories'
import type { Exercise, Programme, Slot, WeekPlan } from './types'

export const DEFAULT_PROGRAMME_ID = 'prog-a'

/**
 * Weekly programmes — each mixes strength, core, balance, carry, mobility, and cardio.
 * Emphasis and exercise picks differ so you can rotate weeks without dropping a category.
 */
export const PROGRAMMES: Programme[] = [
  {
    id: 'prog-a',
    name: 'Programme A',
    focus: 'Strength bias',
    description: 'Heavier push/pull and lower body, with core, balance, mobility, and cardio still in the mix.',
    color: CATEGORY_COLOR.strength,
    order: 0,
    exerciseIds: [
      'ex-goblet-squat',
      'ex-leg-press',
      'ex-glute-bridge',
      'ex-seated-ham-curl',
      'ex-chest-supported-row',
      'ex-lat-pulldown',
      'ex-machine-chest-press',
      'ex-machine-shoulder-press',
      'ex-db-curl',
      'ex-tricep-pushdown',
      'ex-dead-bug',
      'ex-pallof',
      'ex-farmers-carry',
      'ex-single-leg-balance',
      'ex-cat-cow',
      'ex-hip-flexor',
      'ex-wall-slides',
      'ex-walk',
    ],
    slotTargets: {
      'slot-knee': 4,
      'slot-hip-ext': 4,
      'slot-ham': 2,
      'slot-h-pull': 4,
      'slot-v-pull': 2,
      'slot-h-push': 4,
      'slot-v-push': 2,
      'slot-curl': 2,
      'slot-tricep': 2,
      'slot-core-ctrl': 2,
      'slot-anti-rot': 2,
      'slot-carry': 2,
      'slot-balance': 2,
    },
    cardioMinutes: 45,
    mobilityDays: 4,
    strengthDays: 3,
  },
  {
    id: 'prog-b',
    name: 'Programme B',
    focus: 'Mobility bias',
    description: 'More mobility and control volume, with a lighter but complete strength and balance set.',
    color: CATEGORY_COLOR.mobility,
    order: 1,
    exerciseIds: [
      'ex-sit-to-stand',
      'ex-step-up',
      'ex-hip-thrust',
      'ex-lying-ham-curl',
      'ex-seated-cable-row',
      'ex-assisted-pullup',
      'ex-db-bench',
      'ex-landmine-press',
      'ex-cable-curl',
      'ex-bird-dog',
      'ex-side-plank',
      'ex-farmers-carry',
      'ex-tandem-stance',
      'ex-cat-cow',
      'ex-thoracic-rot',
      'ex-hip-flexor',
      'ex-9090',
      'ex-ankle-mob',
      'ex-chest-stretch',
      'ex-wall-slides',
      'ex-walk',
      'ex-cycle',
    ],
    slotTargets: {
      'slot-knee': 2,
      'slot-hip-ext': 2,
      'slot-ham': 2,
      'slot-h-pull': 2,
      'slot-v-pull': 2,
      'slot-h-push': 2,
      'slot-v-push': 2,
      'slot-curl': 2,
      'slot-core-ctrl': 4,
      'slot-anti-rot': 2,
      'slot-carry': 2,
      'slot-balance': 2,
    },
    cardioMinutes: 60,
    mobilityDays: 6,
    strengthDays: 2,
  },
  {
    id: 'prog-c',
    name: 'Programme C',
    focus: 'Control bias',
    description: 'Core and balance forward, with solid strength patterns and steady cardio/mobility.',
    color: CATEGORY_COLOR.core,
    order: 2,
    exerciseIds: [
      'ex-goblet-squat',
      'ex-sit-to-stand',
      'ex-glute-bridge',
      'ex-seated-ham-curl',
      'ex-chest-supported-row',
      'ex-lat-pulldown',
      'ex-machine-chest-press',
      'ex-machine-shoulder-press',
      'ex-dead-bug',
      'ex-bird-dog',
      'ex-pallof',
      'ex-side-plank',
      'ex-farmers-carry',
      'ex-single-leg-balance',
      'ex-tandem-stance',
      'ex-cat-cow',
      'ex-thoracic-rot',
      'ex-9090',
      'ex-ankle-mob',
      'ex-walk',
    ],
    slotTargets: {
      'slot-knee': 2,
      'slot-hip-ext': 2,
      'slot-ham': 2,
      'slot-h-pull': 2,
      'slot-v-pull': 2,
      'slot-h-push': 2,
      'slot-v-push': 2,
      'slot-core-ctrl': 4,
      'slot-anti-rot': 4,
      'slot-carry': 2,
      'slot-balance': 4,
    },
    cardioMinutes: 50,
    mobilityDays: 5,
    strengthDays: 2,
  },
  {
    id: 'prog-d',
    name: 'Programme D',
    focus: 'Conditioning bias',
    description: 'Higher cardio and carry work, with a full strength, core, balance, and mobility backbone.',
    color: CATEGORY_COLOR.cardio,
    order: 3,
    exerciseIds: [
      'ex-goblet-squat',
      'ex-step-up',
      'ex-glute-bridge',
      'ex-seated-cable-row',
      'ex-assisted-pullup',
      'ex-machine-chest-press',
      'ex-landmine-press',
      'ex-db-curl',
      'ex-dead-bug',
      'ex-pallof',
      'ex-farmers-carry',
      'ex-single-leg-balance',
      'ex-cat-cow',
      'ex-hip-flexor',
      'ex-wall-slides',
      'ex-chest-stretch',
      'ex-walk',
      'ex-cycle',
      'ex-elliptical',
    ],
    slotTargets: {
      'slot-knee': 2,
      'slot-hip-ext': 2,
      'slot-h-pull': 2,
      'slot-v-pull': 2,
      'slot-h-push': 2,
      'slot-v-push': 2,
      'slot-curl': 2,
      'slot-core-ctrl': 2,
      'slot-anti-rot': 2,
      'slot-carry': 4,
      'slot-balance': 2,
    },
    cardioMinutes: 90,
    mobilityDays: 4,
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

export function programmeShortLabel(name: string) {
  const match = name.match(/\b([A-Z])\b/i)
  if (match?.[1]) return match[1].toUpperCase()
  const letter = name.replace(/^programme\s+/i, '').trim().charAt(0)
  return letter ? letter.toUpperCase() : '?'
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

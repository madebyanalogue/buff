import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PROGRAMME_ID,
  PROGRAMMES,
  applyProgrammeToPlan,
  filterExercisesForProgramme,
  filterSlotsForProgramme,
  getProgramme,
  slotTargetsForProgramme,
} from '../shared/programmes'
import type { Exercise, Slot, WeekPlan } from '../shared/types'

const slots: Slot[] = [
  { id: 'slot-knee', name: 'Knee', category: 'strength', targetSets: 4, defaultExerciseId: 'ex-goblet-squat', alternativeExerciseIds: [] },
  { id: 'slot-core-ctrl', name: 'Core', category: 'core', targetSets: 4, defaultExerciseId: 'ex-dead-bug', alternativeExerciseIds: [] },
  { id: 'slot-anti-rot', name: 'Anti-rot', category: 'core', targetSets: 2, defaultExerciseId: 'ex-pallof', alternativeExerciseIds: [] },
  { id: 'slot-balance', name: 'Bal', category: 'balance', targetSets: 2, defaultExerciseId: 'ex-single-leg-balance', alternativeExerciseIds: [] },
  { id: 'slot-carry', name: 'Carry', category: 'carry', targetSets: 2, defaultExerciseId: 'ex-farmers-carry', alternativeExerciseIds: [] },
  { id: 'slot-h-pull', name: 'H pull', category: 'strength', targetSets: 4, defaultExerciseId: 'ex-chest-supported-row', alternativeExerciseIds: [] },
]

function exercise(id: string): Exercise {
  return {
    id,
    name: id,
    slotId: null,
    equipment: 'none',
    trackingType: 'duration',
    repMin: null,
    repMax: null,
    currentWeightKg: null,
    weightStepKg: 2,
    weightMode: 'bodyweight',
    enabled: true,
    notes: '',
    guideId: `g-${id}`,
    unilateral: false,
    movement: 'mobility',
  }
}

describe('programmes', () => {
  it('defaults to programme A', () => {
    expect(getProgramme(undefined).id).toBe(DEFAULT_PROGRAMME_ID)
  })

  it('every programme includes strength, core, balance, and carry slots', () => {
    for (const prog of PROGRAMMES) {
      const active = filterSlotsForProgramme(slots, prog.id).map((s) => s.category)
      expect(active).toContain('strength')
      expect(active).toContain('core')
      expect(active).toContain('balance')
      expect(active).toContain('carry')
      expect(prog.exerciseIds.some((id) => id.startsWith('ex-') && (
        id.includes('cat-cow') || id.includes('hip-flexor') || id.includes('thoracic')
          || id.includes('9090') || id.includes('wall-slides') || id.includes('ankle') || id.includes('chest-stretch')
      ))).toBe(true)
      expect(prog.exerciseIds.some((id) => id === 'ex-walk' || id === 'ex-cycle' || id === 'ex-elliptical')).toBe(true)
    }
  })

  it('keeps curated exercise membership', () => {
    const progB = getProgramme('prog-b')
    const ids = filterExercisesForProgramme(
      [exercise('ex-cat-cow'), exercise('ex-goblet-squat'), exercise('ex-hip-flexor')],
      progB.id,
    ).map((e) => e.id)
    expect(ids).toEqual(['ex-cat-cow', 'ex-hip-flexor'])
  })

  it('applies slot targets when switching programme', () => {
    const progC = getProgramme('prog-c')
    const targets = slotTargetsForProgramme(progC, slots)
    expect(targets['slot-balance']).toBe(4)
    expect(targets['slot-core-ctrl']).toBe(4)

    const plan = applyProgrammeToPlan(
      {
        weekStartLocal: '2026-03-16',
        slotTargets: { 'slot-knee': 4 },
        cardioMinutes: 60,
        mobilityDays: 5,
        strengthDays: 2,
        boostedSlotTargets: {},
        boostedCardioMinutes: 90,
        boostedMobilityDays: 7,
        boostedStrengthDays: 3,
      } satisfies WeekPlan,
      progC,
      slots,
    )
    expect(plan.programmeId).toBe('prog-c')
    expect(plan.slotTargets['slot-balance']).toBe(4)
    expect(plan.mobilityDays).toBe(5)
  })
})

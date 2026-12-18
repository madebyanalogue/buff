import Dexie, { type Table } from 'dexie'
import dexieCloud from 'dexie-cloud-addon'

/** Strip Vue proxies / non-cloneables before IndexedDB writes. */
function plainClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
import type {
  ActivityLog,
  Exercise,
  ExerciseGuide,
  Programme,
  Session,
  SetLog,
  Settings,
  Slot,
  WeekPlan,
} from './types'
import { buildSeed } from './seed'
import { weekStartMonday } from './dates'
import { withBoostedPlanDefaults } from './progress'
import {
  DEFAULT_PROGRAMME_ID,
  getProgramme,
  nextProgrammeInRotation,
  applyProgrammeToPlan,
} from './programmes'
import { BOOSTED_WEEK } from './types'

/** Catalogue sync level — P01–P04 + adaptive tiers. */
const CATALOGUE_SCHEMA = 4

export class BuffDB extends Dexie {
  exercises!: Table<Exercise, string>
  guides!: Table<ExerciseGuide, string>
  slots!: Table<Slot, string>
  weekPlans!: Table<WeekPlan, string>
  sessions!: Table<Session, string>
  setLogs!: Table<SetLog, string>
  activityLogs!: Table<ActivityLog, string>
  settings!: Table<Settings, string>
  programmes!: Table<Programme, string>

  constructor() {
    super('buff', { addons: [dexieCloud] })
    this.version(1).stores({
      exercises: 'id, slotId, enabled, movement, name',
      guides: 'id, exerciseId',
      slots: 'id, category',
      weekPlans: 'weekStartLocal',
      sessions: 'id, status, startedAt',
      setLogs: 'id, sessionId, exerciseId, slotId, localDate, deleted',
      activityLogs: 'id, type, localDate',
      settings: 'id',
    })
    this.version(2).stores({
      programmes: 'id, order',
    })
  }
}

let dbInstance: BuffDB | null = null
let cloudConfigured = false

export function getDb(): BuffDB {
  if (!dbInstance) dbInstance = new BuffDB()
  return dbInstance
}

export function configureDexieCloud(databaseUrl: string): void {
  if (cloudConfigured || !databaseUrl) return
  cloudConfigured = true
  getDb().cloud.configure({
    databaseUrl,
    requireAuth: false,
    customLoginGui: true,
  })
}

export async function ensureSeeded(preset: 'reduced' | 'full' = 'reduced'): Promise<void> {
  const db = getDb()
  const existing = await db.settings.get('settings')
  if (existing) {
    await syncBuiltInCatalogue(existing)
    await ensureCurrentWeekPlan()
    return
  }

  const seed = buildSeed(preset)
  await db.transaction(
    'rw',
    [db.exercises, db.guides, db.slots, db.weekPlans, db.settings],
    async () => {
      await db.exercises.bulkPut(plainClone(seed.exercises))
      await db.guides.bulkPut(plainClone(seed.guides))
      await db.slots.bulkPut(plainClone(seed.slots))
      await db.weekPlans.put(plainClone(seed.weekPlan))
      await db.settings.put(plainClone(seed.settings))
    },
  )
}

/**
 * Non-destructive catalogue sync: add missing exercises/slots/guides,
 * refresh names/alternatives, never overwrite currentWeightKg or wipe history.
 */
async function syncBuiltInCatalogue(settings: Settings): Promise<void> {
  if ((settings.schemaVersion ?? 1) >= CATALOGUE_SCHEMA) return

  const db = getDb()
  const seed = buildSeed(settings.onboardingPreset === 'full' ? 'full' : 'reduced')
  const existingExercises = await db.exercises.toArray()
  const byId = Object.fromEntries(existingExercises.map((e) => [e.id, e]))

  await db.transaction('rw', [db.exercises, db.guides, db.slots, db.settings], async () => {
    for (const slot of seed.slots) {
      const current = await db.slots.get(slot.id)
      if (!current) {
        await db.slots.put(plainClone(slot))
      } else {
        await db.slots.put(plainClone({
          ...current,
          name: slot.name,
          category: slot.category,
          alternativeExerciseIds: slot.alternativeExerciseIds,
          // Keep user's defaultExerciseId / targetSets
          defaultExerciseId: current.defaultExerciseId || slot.defaultExerciseId,
        }))
      }
    }

    const extendedLibrary = settings.extendedLibrary ?? false

    for (const ex of seed.exercises) {
      const current = byId[ex.id]
      if (!current) {
        await db.exercises.put(plainClone(ex))
      } else {
        // Do not invent enabledOverride from old defaults (provenance unknown).
        const tier = ex.tier ?? 'standard'
        const override = current.enabledOverride ?? null
        const nextEnabled = override != null
          ? override
          : (tier === 'extended' ? extendedLibrary : true)
        await db.exercises.put(plainClone({
          ...current,
          name: ex.name,
          slotId: ex.slotId,
          equipment: ex.equipment,
          trackingType: ex.trackingType,
          repMin: ex.repMin,
          repMax: ex.repMax,
          weightMode: ex.weightMode,
          weightStepKg: ex.weightStepKg,
          unilateral: ex.unilateral,
          movement: ex.movement,
          guideId: ex.guideId,
          tier,
          enabledOverride: override,
          enabled: nextEnabled,
          // Preserve currentWeightKg + notes
        }))
      }
    }

    for (const guide of seed.guides) {
      await db.guides.put(plainClone(guide))
    }

    await db.settings.put(plainClone({
      ...settings,
      schemaVersion: CATALOGUE_SCHEMA,
      programmeAutoRotate: settings.programmeAutoRotate ?? false,
      extendedLibrary,
    }))
  })

  // Refresh current-week targets from the redesigned built-in programmes.
  const weekStart = weekStartMonday()
  const plan = await db.weekPlans.get(weekStart)
  if (!plan) return
  const programme = getProgramme(plan.programmeId ?? plan.systemId)
  if (programme.custom) return

  const slots = await db.slots.toArray()
  const exercises = await db.exercises.toArray()
  const exerciseById = Object.fromEntries(exercises.map((e) => [e.id, e]))
  const next = applyProgrammeToPlan(plan, programme, slots)
  await db.weekPlans.put(plainClone(next))
  for (const slot of slots) {
    const pick = programme.exerciseIds.find((id) => exerciseById[id]?.slotId === slot.id)
    await db.slots.put(plainClone({
      ...slot,
      targetSets: next.slotTargets[slot.id] ?? 0,
      defaultExerciseId: pick ?? slot.defaultExerciseId,
    }))
  }
}

/** Create or return a week plan for any Monday key (no auto-rotate unless current week). */
export async function ensureWeekPlanAt(weekStart: string): Promise<WeekPlan> {
  const db = getDb()
  const existing = await db.weekPlans.get(weekStart)
  const slots = await db.slots.toArray()
  if (existing) {
    const normalized = withBoostedPlanDefaults(existing, slots)
    if (
      !existing.boostedSlotTargets
      || existing.boostedCardioMinutes == null
      || existing.boostedMobilityDays == null
      || existing.boostedStrengthDays == null
      || !existing.programmeId
    ) {
      await db.weekPlans.put(plainClone(normalized))
    }
    return normalized
  }

  const settings = await db.settings.get('settings')
  const previous = await db.weekPlans.orderBy('weekStartLocal').reverse().first()
  const isCurrent = weekStart === weekStartMonday()

  let programmeId = previous?.programmeId ?? previous?.systemId ?? DEFAULT_PROGRAMME_ID
  if (isCurrent && settings?.programmeAutoRotate && previous?.weekStartLocal !== weekStart) {
    programmeId = nextProgrammeInRotation(programmeId)
  }
  const programme = getProgramme(programmeId)

  const slotTargets: Record<string, number> = {}
  const boostedSlotTargets: Record<string, number> = {}
  for (const slot of slots) {
    slotTargets[slot.id] = programme.slotTargets[slot.id] ?? 0
    boostedSlotTargets[slot.id] = previous?.boostedSlotTargets?.[slot.id] ?? slot.targetSets
  }

  let plan: WeekPlan = {
    weekStartLocal: weekStart,
    slotTargets,
    cardioMinutes: programme.cardioMinutes ?? previous?.cardioMinutes ?? 60,
    mobilityDays: programme.mobilityDays ?? previous?.mobilityDays ?? 5,
    strengthDays: programme.strengthDays ?? previous?.strengthDays ?? 2,
    boostedSlotTargets,
    boostedCardioMinutes: previous?.boostedCardioMinutes ?? BOOSTED_WEEK.cardioMinutes,
    boostedMobilityDays: previous?.boostedMobilityDays ?? BOOSTED_WEEK.mobilityDays,
    boostedStrengthDays: previous?.boostedStrengthDays ?? BOOSTED_WEEK.strengthDays,
    programmeId,
    systemId: programmeId,
  }

  plan = applyProgrammeToPlan(plan, programme, slots)

  if (isCurrent && settings?.onboardingPreset === 'reduced' && !previous) {
    for (const id of Object.keys(plan.slotTargets)) {
      const n = plan.slotTargets[id] ?? 0
      plan.slotTargets[id] = n <= 0 ? 0 : Math.ceil(n / 2)
    }
  }

  await db.weekPlans.put(plainClone(plan))
  return plan
}

export async function ensureCurrentWeekPlan(): Promise<WeekPlan> {
  return ensureWeekPlanAt(weekStartMonday())
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false
  try {
    return await navigator.storage.persist()
  } catch {
    return false
  }
}

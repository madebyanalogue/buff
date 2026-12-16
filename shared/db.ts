import Dexie, { type Table } from 'dexie'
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
import { DEFAULT_PROGRAMME_ID } from './programmes'
import { BOOSTED_WEEK } from './types'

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
    super('buff')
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

export function getDb(): BuffDB {
  if (!dbInstance) dbInstance = new BuffDB()
  return dbInstance
}

export async function ensureSeeded(preset: 'reduced' | 'full' = 'reduced'): Promise<void> {
  const db = getDb()
  const existing = await db.settings.get('settings')
  if (existing) {
    await ensureCurrentWeekPlan()
    return
  }

  const seed = buildSeed(preset)
  await db.transaction(
    'rw',
    [db.exercises, db.guides, db.slots, db.weekPlans, db.settings],
    async () => {
      await db.exercises.bulkPut(seed.exercises)
      await db.guides.bulkPut(seed.guides)
      await db.slots.bulkPut(seed.slots)
      await db.weekPlans.put(seed.weekPlan)
      await db.settings.put(seed.settings)
    },
  )
}

export async function ensureCurrentWeekPlan(): Promise<WeekPlan> {
  const db = getDb()
  const weekStart = weekStartMonday()
  const existing = await db.weekPlans.get(weekStart)
  const slots = await db.slots.toArray()
  if (existing) {
    const normalized = withBoostedPlanDefaults(existing, slots)
    if (
      !existing.boostedSlotTargets
      || existing.boostedCardioMinutes == null
      || existing.boostedMobilityDays == null
      || existing.boostedStrengthDays == null
    ) {
      await db.weekPlans.put(normalized)
    }
    return normalized
  }

  const settings = await db.settings.get('settings')
  const previous = await db.weekPlans.orderBy('weekStartLocal').reverse().first()

  const slotTargets: Record<string, number> = {}
  const boostedSlotTargets: Record<string, number> = {}
  for (const slot of slots) {
    slotTargets[slot.id] = previous?.slotTargets[slot.id] ?? slot.targetSets
    boostedSlotTargets[slot.id] = previous?.boostedSlotTargets?.[slot.id] ?? slot.targetSets
  }

  const plan: WeekPlan = {
    weekStartLocal: weekStart,
    slotTargets,
    cardioMinutes: previous?.cardioMinutes ?? 60,
    mobilityDays: previous?.mobilityDays ?? 5,
    strengthDays: previous?.strengthDays ?? 2,
    boostedSlotTargets,
    boostedCardioMinutes: previous?.boostedCardioMinutes ?? BOOSTED_WEEK.cardioMinutes,
    boostedMobilityDays: previous?.boostedMobilityDays ?? BOOSTED_WEEK.mobilityDays,
    boostedStrengthDays: previous?.boostedStrengthDays ?? BOOSTED_WEEK.strengthDays,
    programmeId: previous?.programmeId ?? previous?.systemId ?? DEFAULT_PROGRAMME_ID,
    systemId: previous?.programmeId ?? previous?.systemId ?? DEFAULT_PROGRAMME_ID,
  }

  // Snapshot uses current targets; historical plans remain untouched
  if (settings?.onboardingPreset === 'reduced' && !previous) {
    for (const id of Object.keys(slotTargets)) {
      const n = slotTargets[id] ?? 0
      slotTargets[id] = n <= 0 ? 0 : Math.ceil(n / 2)
    }
  }

  await db.weekPlans.put(plan)
  return plan
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false
  try {
    return await navigator.storage.persist()
  } catch {
    return false
  }
}

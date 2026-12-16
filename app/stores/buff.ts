import { defineStore } from 'pinia'
import { v4 as uuid } from 'uuid'
import {
  ensureCurrentWeekPlan,
  ensureSeeded,
  getDb,
  requestPersistentStorage,
} from '../../shared/db'
import { computeWeekProgress, remainingSetsForSlot } from '../../shared/progress'
import {
  addDays,
  formatDisplayDate,
  isoNow,
  toLocalDateKey,
  weekStartMonday,
} from '../../shared/dates'
import type {
  ActivityLog,
  BackupPayload,
  Block,
  BlockType,
  Difficulty,
  Exercise,
  ExerciseGuide,
  Session,
  SetLog,
  Settings,
  Slot,
  WeekPlan,
  WeekProgress,
} from '../../shared/types'

export const useBuffStore = defineStore('buff', {
  state: () => ({
    ready: false,
    exercises: [] as Exercise[],
    guides: [] as ExerciseGuide[],
    slots: [] as Slot[],
    weekPlan: null as WeekPlan | null,
    sessions: [] as Session[],
    setLogs: [] as SetLog[],
    activityLogs: [] as ActivityLog[],
    settings: null as Settings | null,
    activeSessionId: null as string | null,
    undoStack: [] as string[],
    selectedWeekStart: weekStartMonday(),
  }),

  getters: {
    activeSession(state): Session | null {
      return state.sessions.find((s) => s.id === state.activeSessionId && s.status !== 'finished')
        ?? state.sessions.find((s) => s.status === 'active' || s.status === 'paused')
        ?? null
    },
    exerciseMap(state): Record<string, Exercise> {
      return Object.fromEntries(state.exercises.map((e) => [e.id, e]))
    },
    guideMap(state): Record<string, ExerciseGuide> {
      return Object.fromEntries(state.guides.map((g) => [g.id, g]))
    },
    weekProgress(state): WeekProgress | null {
      if (!state.weekPlan) return null
      return computeWeekProgress({
        weekStartLocal: state.selectedWeekStart,
        slots: state.slots,
        plan: state.weekPlan,
        setLogs: state.setLogs,
        activityLogs: state.activityLogs,
      })
    },
  },

  actions: {
    async init() {
      if (!import.meta.client) return
      await ensureSeeded('reduced')
      await requestPersistentStorage()
      await this.reload()
      const active = this.sessions.find((s) => s.status === 'active' || s.status === 'paused')
      this.activeSessionId = active?.id ?? null
      this.ready = true
    },

    async reload() {
      const db = getDb()
      const weekStart = this.selectedWeekStart
      await ensureCurrentWeekPlan()
      const [exercises, guides, slots, weekPlan, sessions, setLogs, activityLogs, settings] =
        await Promise.all([
          db.exercises.toArray(),
          db.guides.toArray(),
          db.slots.toArray(),
          db.weekPlans.get(weekStart).then(async (p) => p ?? db.weekPlans.get(weekStartMonday())),
          db.sessions.orderBy('startedAt').reverse().toArray(),
          db.setLogs.toArray(),
          db.activityLogs.toArray(),
          db.settings.get('settings'),
        ])
      this.exercises = exercises
      this.guides = guides
      this.slots = slots
      this.weekPlan = weekPlan ?? null
      this.sessions = sessions
      this.setLogs = setLogs
      this.activityLogs = activityLogs
      this.settings = settings ?? null
    },

    async selectWeek(weekStartLocal: string) {
      this.selectedWeekStart = weekStartLocal
      const db = getDb()
      let plan = await db.weekPlans.get(weekStartLocal)
      if (!plan && weekStartLocal === weekStartMonday()) {
        plan = await ensureCurrentWeekPlan()
      }
      if (plan) this.weekPlan = plan
    },

    remainingForExercise(exerciseId: string): number {
      const ex = this.exerciseMap[exerciseId]
      if (!ex?.slotId || !this.weekProgress) return 0
      const slotProgress = this.weekProgress.slots.find((s) => s.slotId === ex.slotId)
      return remainingSetsForSlot(slotProgress)
    },

    lightsForExercise(exerciseId: string): { completed: number; target: number } {
      const ex = this.exerciseMap[exerciseId]
      if (!ex?.slotId || !this.weekProgress) return { completed: 0, target: 0 }
      const slotProgress = this.weekProgress.slots.find((s) => s.slotId === ex.slotId)
      return {
        completed: slotProgress?.completed ?? 0,
        target: slotProgress?.target ?? 0,
      }
    },

    async completeOnboarding(preset: 'reduced' | 'full') {
      const db = getDb()
      const slots = await db.slots.toArray()
      const weekStart = weekStartMonday()
      const slotTargets: Record<string, number> = {}
      for (const slot of slots) {
        const n = slot.targetSets
        slotTargets[slot.id] = preset === 'reduced' ? (n <= 0 ? 0 : Math.ceil(n / 2)) : n
      }
      const plan: WeekPlan = {
        weekStartLocal: weekStart,
        slotTargets,
        cardioMinutes: 60,
        mobilityDays: 5,
        strengthDays: 2,
      }
      await db.weekPlans.put(plan)
      if (this.settings) {
        this.settings.onboardingPreset = preset
        this.settings.onboardingComplete = true
        await db.settings.put(this.settings)
      }
      await this.reload()
    },

    async startSession() {
      if (this.activeSession) return this.activeSession
      const session: Session = {
        id: uuid(),
        startedAt: isoNow(),
        endedAt: null,
        status: 'active',
        blocks: [],
        notes: '',
      }
      await getDb().sessions.put(session)
      this.sessions.unshift(session)
      this.activeSessionId = session.id
      return session
    },

    async pauseSession() {
      const s = this.activeSession
      if (!s) return
      s.status = 'paused'
      await getDb().sessions.put(s)
    },

    async resumeSession() {
      const s = this.activeSession
      if (!s) return
      s.status = 'active'
      await getDb().sessions.put(s)
    },

    async finishSession() {
      const s = this.activeSession
      if (!s) return
      s.status = 'finished'
      s.endedAt = isoNow()
      await getDb().sessions.put(s)
      this.activeSessionId = null
    },

    async addBlock(type: BlockType, exerciseIds: string[]) {
      const s = this.activeSession ?? await this.startSession()
      const block: Block = {
        id: uuid(),
        type,
        exerciseIds,
        plannedRounds: 1,
        order: s.blocks.length,
      }
      s.blocks.push(block)
      await getDb().sessions.put(s)
      return block
    },

    async removeBlock(blockId: string) {
      const s = this.activeSession
      if (!s) return
      s.blocks = s.blocks.filter((b) => b.id !== blockId).map((b, i) => ({ ...b, order: i }))
      await getDb().sessions.put(s)
    },

    async reorderBlocks(from: number, to: number) {
      const s = this.activeSession
      if (!s) return
      const blocks = [...s.blocks]
      const item = blocks[from]
      if (!item) return
      blocks.splice(from, 1)
      blocks.splice(to, 0, item)
      s.blocks = blocks.map((b, i) => ({ ...b, order: i }))
      await getDb().sessions.put(s)
    },

    async updateBlockRounds(blockId: string, rounds: number) {
      const s = this.activeSession
      if (!s) return
      const block = s.blocks.find((b) => b.id === blockId)
      if (!block) return
      block.plannedRounds = Math.max(1, rounds)
      await getDb().sessions.put(s)
    },

    async logSet(input: {
      blockId: string
      exerciseId: string
      roundIndex: number
      reps: number | null
      weightKg: number | null
      durationSeconds: number | null
      warmup?: boolean
      difficulty?: Difficulty | null
      notes?: string
    }) {
      const s = this.activeSession ?? await this.startSession()
      const ex = this.exerciseMap[input.exerciseId]
      const log: SetLog = {
        id: uuid(),
        sessionId: s.id,
        blockId: input.blockId,
        exerciseId: input.exerciseId,
        slotId: ex?.slotId ?? null,
        localDate: toLocalDateKey(),
        timestamp: isoNow(),
        roundIndex: input.roundIndex,
        reps: input.reps,
        weightKg: input.weightKg,
        weightMode: ex?.weightMode ?? 'bodyweight',
        durationSeconds: input.durationSeconds,
        warmup: input.warmup ?? false,
        difficulty: input.difficulty ?? null,
        notes: input.notes ?? '',
        deleted: false,
      }
      await getDb().setLogs.put(log)
      this.setLogs.push(log)
      this.undoStack.push(log.id)

      if (input.weightKg != null && ex && !input.warmup) {
        ex.currentWeightKg = input.weightKg
        await getDb().exercises.put(ex)
      }
      return log
    },

    async undoLastSet() {
      const id = this.undoStack.pop()
      if (!id) return
      await this.deleteSet(id, true)
    },

    async deleteSet(id: string, soft = true) {
      const log = this.setLogs.find((l) => l.id === id)
      if (!log) return
      if (soft) {
        log.deleted = true
        await getDb().setLogs.put(log)
      } else {
        await getDb().setLogs.delete(id)
        this.setLogs = this.setLogs.filter((l) => l.id !== id)
      }
    },

    async editSet(id: string, patch: Partial<Pick<SetLog, 'reps' | 'weightKg' | 'durationSeconds' | 'notes' | 'difficulty' | 'warmup'>>) {
      const log = this.setLogs.find((l) => l.id === id)
      if (!log) return
      Object.assign(log, patch)
      await getDb().setLogs.put(log)
    },

    async updateExercise(id: string, patch: Partial<Exercise>) {
      const ex = this.exercises.find((e) => e.id === id)
      if (!ex) return
      Object.assign(ex, patch)
      await getDb().exercises.put(ex)
    },

    async updateSlotTarget(slotId: string, target: number) {
      if (!this.weekPlan) return
      const currentWeek = weekStartMonday()
      if (this.selectedWeekStart !== currentWeek) return
      this.weekPlan.slotTargets[slotId] = Math.max(0, target)
      await getDb().weekPlans.put(this.weekPlan)
      const slot = this.slots.find((s) => s.id === slotId)
      if (slot) {
        slot.targetSets = Math.max(0, target)
        await getDb().slots.put(slot)
      }
    },

    async updateWeekMeta(patch: Partial<Pick<WeekPlan, 'cardioMinutes' | 'mobilityDays' | 'strengthDays'>>) {
      if (!this.weekPlan) return
      if (this.selectedWeekStart !== weekStartMonday()) return
      Object.assign(this.weekPlan, patch)
      await getDb().weekPlans.put(this.weekPlan)
    },

    async logActivity(input: Omit<ActivityLog, 'id'>) {
      const log: ActivityLog = { ...input, id: uuid() }
      await getDb().activityLogs.put(log)
      this.activityLogs.push(log)
      return log
    },

    async deleteActivity(id: string) {
      await getDb().activityLogs.delete(id)
      this.activityLogs = this.activityLogs.filter((a) => a.id !== id)
    },

    async updateSettings(patch: Partial<Settings>) {
      if (!this.settings) return
      Object.assign(this.settings, patch)
      await getDb().settings.put(this.settings)
    },

    async exportBackup(): Promise<BackupPayload> {
      const db = getDb()
      const [exercises, guides, slots, weekPlans, sessions, setLogs, activityLogs, settings] =
        await Promise.all([
          db.exercises.toArray(),
          db.guides.toArray(),
          db.slots.toArray(),
          db.weekPlans.toArray(),
          db.sessions.toArray(),
          db.setLogs.toArray(),
          db.activityLogs.toArray(),
          db.settings.get('settings'),
        ])
      return {
        schemaVersion: settings?.schemaVersion ?? 1,
        exportedAt: isoNow(),
        exercises,
        guides,
        slots,
        weekPlans,
        sessions,
        setLogs,
        activityLogs,
        settings: settings!,
      }
    },

    async importBackup(payload: BackupPayload) {
      if (!payload?.schemaVersion || !payload.exercises || !payload.settings) {
        throw new Error('Invalid backup file')
      }
      const db = getDb()
      await db.transaction(
        'rw',
        [
          db.exercises,
          db.guides,
          db.slots,
          db.weekPlans,
          db.sessions,
          db.setLogs,
          db.activityLogs,
          db.settings,
        ],
        async () => {
          await Promise.all([
            db.exercises.clear(),
            db.guides.clear(),
            db.slots.clear(),
            db.weekPlans.clear(),
            db.sessions.clear(),
            db.setLogs.clear(),
            db.activityLogs.clear(),
          ])
          await db.exercises.bulkPut(payload.exercises)
          await db.guides.bulkPut(payload.guides)
          await db.slots.bulkPut(payload.slots)
          await db.weekPlans.bulkPut(payload.weekPlans)
          await db.sessions.bulkPut(payload.sessions)
          await db.setLogs.bulkPut(payload.setLogs)
          await db.activityLogs.bulkPut(payload.activityLogs)
          await db.settings.put(payload.settings)
        },
      )
      this.selectedWeekStart = weekStartMonday()
      await this.reload()
    },

    sessionSets(sessionId: string): SetLog[] {
      return this.setLogs.filter((l) => l.sessionId === sessionId && !l.deleted)
    },

    undercoveredSlots(limit = 5) {
      const progress = this.weekProgress
      if (!progress) return []
      return [...progress.slots]
        .filter((s) => s.target > 0 && s.percent < 100)
        .sort((a, b) => a.percent - b.percent)
        .slice(0, limit)
        .map((s) => {
          const slot = this.slots.find((x) => x.id === s.slotId)!
          const ex = this.exerciseMap[slot.defaultExerciseId]
          return { slot, progress: s, exercise: ex }
        })
    },

    weekLabel() {
      const start = this.selectedWeekStart
      return `${formatDisplayDate(start)} – ${formatDisplayDate(addDays(start, 6))}`
    },
  },
})

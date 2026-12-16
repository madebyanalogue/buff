import { defineStore } from 'pinia'
import { v4 as uuid } from 'uuid'
import {
  ensureCurrentWeekPlan,
  ensureSeeded,
  getDb,
  requestPersistentStorage,
} from '../../shared/db'
import {
  computeWeekProgress,
  defaultBoostedSlotTargets,
  remainingSetsForSlot,
  withBoostedPlanDefaults,
} from '../../shared/progress'
import {
  addDays,
  formatDisplayDate,
  isDateInWeek,
  isoNow,
  toLocalDateKey,
  weekStartMonday,
} from '../../shared/dates'
import {
  CATEGORY_COLOR,
} from '../../shared/categories'
import {
  DEFAULT_PROGRAMME_ID,
  applyProgrammeToPlan,
  getProgramme,
  listProgrammes,
  slotTargetsFromExercises,
} from '../../shared/programmes'
import {
  BOOSTED_WEEK,
  applyTheme,
  logTrack,
  type ActivityLog,
  type BackupPayload,
  type Block,
  type BlockType,
  type Difficulty,
  type Exercise,
  type ExerciseGuide,
  type Programme,
  type ProgressTrack,
  type Session,
  type SetLog,
  type Settings,
  type Slot,
  type ThemeMode,
  type WeekPlan,
  type WeekProgress,
} from '../../shared/types'

const PROGRAMME_COLORS = [
  CATEGORY_COLOR.strength,
  CATEGORY_COLOR.mobility,
  CATEGORY_COLOR.core,
  CATEGORY_COLOR.cardio,
  CATEGORY_COLOR.carry,
  CATEGORY_COLOR.balance,
]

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
    customProgrammes: [] as Programme[],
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
        track: 'standard',
      })
    },
    boostedWeekProgress(state): WeekProgress | null {
      if (!state.weekPlan) return null
      return computeWeekProgress({
        weekStartLocal: state.selectedWeekStart,
        slots: state.slots,
        plan: state.weekPlan,
        setLogs: state.setLogs,
        activityLogs: state.activityLogs,
        track: 'boosted',
      })
    },
    activeProgrammeId(state): string {
      return state.weekPlan?.programmeId
        ?? state.weekPlan?.systemId
        ?? DEFAULT_PROGRAMME_ID
    },
    allProgrammes(state): Programme[] {
      return listProgrammes(state.customProgrammes)
    },
    activeProgramme(): Programme {
      return getProgramme(this.activeProgrammeId, this.customProgrammes)
    },
  },

  actions: {
    async init() {
      if (!import.meta.client) return
      await ensureSeeded('reduced')
      await requestPersistentStorage()
      await this.reload()
      if (this.settings && !this.settings.onboardingComplete) {
        await this.updateSettings({ onboardingComplete: true })
      }
      const active = this.sessions.find((s) => s.status === 'active' || s.status === 'paused')
      this.activeSessionId = active?.id ?? null
      this.ready = true
    },

    async reload() {
      const db = getDb()
      const weekStart = this.selectedWeekStart
      await ensureCurrentWeekPlan()
      const [exercises, guides, slots, weekPlan, sessions, setLogs, activityLogs, settingsRaw, programmes] =
        await Promise.all([
          db.exercises.toArray(),
          db.guides.toArray(),
          db.slots.toArray(),
          db.weekPlans.get(weekStart).then(async (p) => p ?? db.weekPlans.get(weekStartMonday())),
          db.sessions.orderBy('startedAt').reverse().toArray(),
          db.setLogs.toArray(),
          db.activityLogs.toArray(),
          db.settings.get('settings'),
          db.programmes.toArray(),
        ])
      const settings = settingsRaw
        ? {
            ...settingsRaw,
            boostedEnabled: settingsRaw.boostedEnabled ?? false,
            showDetails: settingsRaw.showDetails ?? false,
            onboardingComplete: settingsRaw.onboardingComplete ?? true,
            theme: (settingsRaw.theme === 'light' ? 'light' : 'dark') as ThemeMode,
          }
        : null
      if (
        settings
        && settingsRaw
        && (
          !('boostedEnabled' in settingsRaw)
          || !('showDetails' in settingsRaw)
          || !('theme' in settingsRaw)
        )
      ) {
        await db.settings.put(settings)
      }
      if (settings) applyTheme(settings.theme)
      this.exercises = exercises
      this.guides = guides
      this.slots = slots
      this.weekPlan = weekPlan ? withBoostedPlanDefaults(weekPlan, slots) : null
      this.sessions = sessions
      this.setLogs = setLogs.map((l) => ({ ...l, track: logTrack(l) }))
      this.activityLogs = activityLogs.map((a) => ({ ...a, track: logTrack(a) }))
      this.settings = settings ?? null
      this.customProgrammes = programmes.filter((p) => p.custom)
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
        boostedSlotTargets: defaultBoostedSlotTargets(slots),
        boostedCardioMinutes: BOOSTED_WEEK.cardioMinutes,
        boostedMobilityDays: BOOSTED_WEEK.mobilityDays,
        boostedStrengthDays: BOOSTED_WEEK.strengthDays,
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
        pausedAt: null,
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
      if (!s || s.status === 'paused') return
      s.status = 'paused'
      s.pausedAt = isoNow()
      await getDb().sessions.put(s)
    },

    async resumeSession() {
      const s = this.activeSession
      if (!s) return
      if (s.pausedAt) {
        const pauseMs = Date.now() - new Date(s.pausedAt).getTime()
        s.startedAt = new Date(new Date(s.startedAt).getTime() + pauseMs).toISOString()
        s.pausedAt = null
      }
      s.status = 'active'
      await getDb().sessions.put(s)
    },

    async finishSession() {
      const s = this.activeSession
      if (!s) return
      if (s.pausedAt) {
        const pauseMs = Date.now() - new Date(s.pausedAt).getTime()
        s.startedAt = new Date(new Date(s.startedAt).getTime() + pauseMs).toISOString()
        s.pausedAt = null
      }
      s.status = 'finished'
      s.endedAt = isoNow()
      await getDb().sessions.put(s)
      this.activeSessionId = null
    },

    /** Drop the active session without saving gym time (timer reset). */
    async discardSession() {
      const s = this.activeSession
      if (!s) return
      await getDb().sessions.delete(s.id)
      this.sessions = this.sessions.filter((x) => x.id !== s.id)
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
        track: 'standard',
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

    async setWeekProgramme(programmeId: string) {
      if (!this.weekPlan) return
      if (this.selectedWeekStart !== weekStartMonday()) return
      const programme = getProgramme(programmeId, this.customProgrammes)
      this.weekPlan = applyProgrammeToPlan(this.weekPlan, programme, this.slots)
      await getDb().weekPlans.put(this.weekPlan)
      for (const slot of this.slots) {
        const target = this.weekPlan.slotTargets[slot.id] ?? 0
        if (slot.targetSets !== target) {
          slot.targetSets = target
          await getDb().slots.put(slot)
        }
      }
    },

    resolveProgramme(programmeId: string | null | undefined): Programme {
      return getProgramme(programmeId, this.customProgrammes)
    },

    async createProgramme(input: {
      name: string
      focus: string
      description: string
      exerciseIds: string[]
      cardioMinutes?: number
      mobilityDays?: number
      strengthDays?: number
    }): Promise<Programme> {
      const order = 100 + this.customProgrammes.length
      const color = PROGRAMME_COLORS[this.customProgrammes.length % PROGRAMME_COLORS.length]!
      const programme: Programme = {
        id: `prog-custom-${uuid()}`,
        name: input.name.trim() || 'Custom programme',
        focus: input.focus.trim() || 'Custom',
        description: input.description.trim() || 'Your programme.',
        color,
        order,
        exerciseIds: [...input.exerciseIds],
        slotTargets: slotTargetsFromExercises(input.exerciseIds, this.exercises, this.slots, 2),
        cardioMinutes: input.cardioMinutes ?? 60,
        mobilityDays: input.mobilityDays ?? 5,
        strengthDays: input.strengthDays ?? 2,
        custom: true,
      }
      await getDb().programmes.put(programme)
      this.customProgrammes = [...this.customProgrammes, programme]
      return programme
    },

    async updateProgramme(id: string, patch: Partial<Programme>) {
      const existing = this.customProgrammes.find((p) => p.id === id)
      if (!existing) return
      const next: Programme = {
        ...existing,
        ...patch,
        id: existing.id,
        custom: true,
      }
      if (patch.exerciseIds) {
        next.slotTargets = slotTargetsFromExercises(patch.exerciseIds, this.exercises, this.slots, 2)
      }
      await getDb().programmes.put(next)
      this.customProgrammes = this.customProgrammes.map((p) => (p.id === id ? next : p))
      if (this.activeProgrammeId === id) {
        await this.setWeekProgramme(id)
      }
    },

    async deleteProgramme(id: string) {
      const existing = this.customProgrammes.find((p) => p.id === id)
      if (!existing) return
      await getDb().programmes.delete(id)
      this.customProgrammes = this.customProgrammes.filter((p) => p.id !== id)
      if (this.activeProgrammeId === id) {
        await this.setWeekProgramme(DEFAULT_PROGRAMME_ID)
      }
    },

    async logActivity(input: Omit<ActivityLog, 'id' | 'track'> & { track?: ProgressTrack }) {
      const log: ActivityLog = {
        ...input,
        id: uuid(),
        track: input.track ?? 'standard',
      }
      await getDb().activityLogs.put(log)
      this.activityLogs.push(log)
      return log
    },

    async deleteActivity(id: string) {
      await getDb().activityLogs.delete(id)
      this.activityLogs = this.activityLogs.filter((a) => a.id !== id)
    },

    /** Ensure a finished quick-log session exists for Today light taps (does not become active). */
    async ensureQuickLogSession(): Promise<Session> {
      const today = toLocalDateKey()
      const existing = this.sessions.find(
        (s) => s.notes === '__quick__' && toLocalDateKey(new Date(s.startedAt)) === today,
      )
      if (existing) return existing

      const block: Block = {
        id: uuid(),
        type: 'straight',
        exerciseIds: [],
        plannedRounds: 1,
        order: 0,
      }
      const session: Session = {
        id: uuid(),
        startedAt: isoNow(),
        endedAt: isoNow(),
        status: 'finished',
        blocks: [block],
        notes: '__quick__',
      }
      await getDb().sessions.put(session)
      this.sessions.unshift(session)
      return session
    },

    weekSlotLogs(slotId: string, track: ProgressTrack = 'standard'): SetLog[] {
      const weekStart = weekStartMonday()
      return this.setLogs
        .filter(
          (l) =>
            !l.deleted &&
            !l.warmup &&
            l.slotId === slotId &&
            logTrack(l) === track &&
            isDateInWeek(l.localDate, weekStart),
        )
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    },

    /**
     * Map week set logs onto light indices (0..target-1).
     * Tagged `light:N` / legacy quick roundIndex keep stable positions; untagged pack left into gaps.
     */
    slotLightAssignments(slotId: string, target: number, track: ProgressTrack = 'standard'): (SetLog | null)[] {
      const n = Math.max(0, Math.floor(target))
      const slots: (SetLog | null)[] = Array.from({ length: n }, () => null)
      const untagged: SetLog[] = []

      for (const log of this.weekSlotLogs(slotId, track)) {
        const tagged = /^light:(\d+)$/.exec(log.notes)
        if (tagged) {
          const i = Number(tagged[1])
          if (i >= 0 && i < n && !slots[i]) slots[i] = log
          else untagged.push(log)
          continue
        }
        if (log.notes === 'quick' && log.roundIndex >= 0 && log.roundIndex < n && !slots[log.roundIndex]) {
          slots[log.roundIndex] = log
          continue
        }
        untagged.push(log)
      }

      for (const log of untagged) {
        const empty = slots.findIndex((x) => !x)
        if (empty === -1) break
        slots[empty] = log
      }
      return slots
    },

    slotLightStates(slotId: string, target: number, track: ProgressTrack = 'standard'): boolean[] {
      return this.slotLightAssignments(slotId, target, track).map((log) => !!log)
    },

    /** Toggle a single Today light on/off without left-fill behavior. */
    async toggleSlotLight(slotId: string, index: number, track: ProgressTrack = 'standard') {
      const slot = this.slots.find((s) => s.id === slotId)
      if (!slot) return
      const ex = this.exerciseMap[slot.defaultExerciseId]
      if (!ex) return

      const progress = track === 'boosted' ? this.boostedWeekProgress : this.weekProgress
      const target = progress?.slots.find((s) => s.slotId === slotId)?.target
        ?? (track === 'boosted'
          ? this.weekPlan?.boostedSlotTargets[slotId]
          : this.weekPlan?.slotTargets[slotId])
        ?? slot.targetSets
      if (index < 0 || index >= target) return

      const assignments = this.slotLightAssignments(slotId, target, track)
      const existing = assignments[index]
      if (existing) {
        await this.deleteSet(existing.id, true)
        return
      }

      const session = await this.ensureQuickLogSession()
      const blockId = session.blocks[0]?.id ?? uuid()
      const isDuration = ex.trackingType === 'duration'
      const log: SetLog = {
        id: uuid(),
        sessionId: session.id,
        blockId,
        exerciseId: ex.id,
        slotId,
        localDate: toLocalDateKey(),
        timestamp: isoNow(),
        roundIndex: index,
        reps: isDuration ? null : (ex.repMin ?? 10),
        weightKg: ex.weightMode === 'bodyweight' ? null : ex.currentWeightKg,
        weightMode: ex.weightMode,
        durationSeconds: isDuration ? 30 : null,
        warmup: false,
        difficulty: null,
        notes: `light:${index}`,
        deleted: false,
        track,
      }
      await getDb().setLogs.put(log)
      this.setLogs.push(log)
    },

    /**
     * Sync weekly working-set count for a slot by adding/removing set logs (left-fill).
     */
    async syncSlotCompleted(slotId: string, desired: number, track: ProgressTrack = 'standard') {
      const slot = this.slots.find((s) => s.id === slotId)
      if (!slot) return
      const ex = this.exerciseMap[slot.defaultExerciseId]
      if (!ex) return

      const current = this.weekSlotLogs(slotId, track)
      const target = Math.max(0, Math.floor(desired))

      if (target > current.length) {
        const session = await this.ensureQuickLogSession()
        const blockId = session.blocks[0]?.id ?? uuid()
        const toAdd = target - current.length
        for (let i = 0; i < toAdd; i++) {
          const lightIndex = current.length + i
          const isDuration = ex.trackingType === 'duration'
          const log: SetLog = {
            id: uuid(),
            sessionId: session.id,
            blockId,
            exerciseId: ex.id,
            slotId,
            localDate: toLocalDateKey(),
            timestamp: isoNow(),
            roundIndex: lightIndex,
            reps: isDuration ? null : (ex.repMin ?? 10),
            weightKg: ex.weightMode === 'bodyweight' ? null : ex.currentWeightKg,
            weightMode: ex.weightMode,
            durationSeconds: isDuration ? 30 : null,
            warmup: false,
            difficulty: null,
            notes: `light:${lightIndex}`,
            deleted: false,
            track,
          }
          await getDb().setLogs.put(log)
          this.setLogs.push(log)
        }
      } else if (target < current.length) {
        const assignments = this.slotLightAssignments(slotId, Math.max(current.length, target), track)
        const remove: SetLog[] = []
        for (let i = assignments.length - 1; i >= target; i--) {
          const log = assignments[i]
          if (log) remove.push(log)
        }
        if (remove.length < current.length - target) {
          const keep = new Set(remove.map((l) => l.id))
          for (const log of [...current].reverse()) {
            if (remove.length >= current.length - target) break
            if (!keep.has(log.id)) {
              remove.push(log)
              keep.add(log.id)
            }
          }
        }
        for (const log of remove) {
          await this.deleteSet(log.id, true)
        }
      }
    },

    async updateSettings(patch: Partial<Settings>) {
      if (!this.settings) return
      this.settings = { ...this.settings, ...patch }
      await getDb().settings.put(this.settings)
      if (patch.theme) applyTheme(patch.theme)
    },

    async exportBackup(): Promise<BackupPayload> {
      const db = getDb()
      const [exercises, guides, slots, weekPlans, sessions, setLogs, activityLogs, settings, programmes] =
        await Promise.all([
          db.exercises.toArray(),
          db.guides.toArray(),
          db.slots.toArray(),
          db.weekPlans.toArray(),
          db.sessions.toArray(),
          db.setLogs.toArray(),
          db.activityLogs.toArray(),
          db.settings.get('settings'),
          db.programmes.toArray(),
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
        programmes,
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
          db.programmes,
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
            db.programmes.clear(),
          ])
          await db.exercises.bulkPut(payload.exercises)
          await db.guides.bulkPut(payload.guides)
          await db.slots.bulkPut(payload.slots)
          await db.weekPlans.bulkPut(payload.weekPlans)
          await db.sessions.bulkPut(payload.sessions)
          await db.setLogs.bulkPut(payload.setLogs)
          await db.activityLogs.bulkPut(payload.activityLogs)
          if (payload.programmes?.length) {
            await db.programmes.bulkPut(payload.programmes.filter((p) => p.custom))
          }
          await db.settings.put({
            ...payload.settings,
            boostedEnabled: payload.settings.boostedEnabled ?? false,
            showDetails: payload.settings.showDetails ?? false,
            onboardingComplete: payload.settings.onboardingComplete ?? true,
            theme: payload.settings.theme === 'light' ? 'light' : 'dark',
          })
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

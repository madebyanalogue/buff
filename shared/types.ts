export type TrackingType = 'sets_reps' | 'duration' | 'reps_only' | 'bodyweight'
export type WeightMode = 'per_dumbbell' | 'total_barbell' | 'machine_stack' | 'bodyweight'
export type SlotCategory = 'strength' | 'core' | 'carry' | 'balance' | 'mobility' | 'cardio'
export type BlockType = 'straight' | 'superset' | 'triset' | 'giant' | 'circuit'
export type SessionStatus = 'active' | 'paused' | 'finished'
export type Difficulty = 'easy' | 'comfortable' | 'challenging' | 'too_difficult'
export type ActivityType = 'cardio' | 'mobility' | 'sit_break'
export type MediaType = 'article' | 'video' | 'page'
export type OnboardingPreset = 'reduced' | 'full'
/** Standard and boosted week goals are tracked separately. */
export type ProgressTrack = 'standard' | 'boosted'
export type ThemeMode = 'dark' | 'light'

export interface GuideSource {
  name: string
  url: string
  mediaType: MediaType
  verifiedAt: string | null
}

export interface ExerciseGuide {
  id: string
  exerciseId: string
  equipment: string
  setup: string
  cues: string[]
  commonMistakes: string[]
  breathing: string | null
  alternativeExerciseIds: string[]
  safetyNote: string | null
  sources: GuideSource[]
}

export interface Exercise {
  id: string
  name: string
  slotId: string | null
  equipment: string
  trackingType: TrackingType
  repMin: number | null
  repMax: number | null
  currentWeightKg: number | null
  weightStepKg: number
  weightMode: WeightMode
  enabled: boolean
  notes: string
  guideId: string
  unilateral: boolean
  movement: 'lift' | 'cardio' | 'mobility' | 'balance' | 'core'
}

export interface Slot {
  id: string
  name: string
  category: SlotCategory
  targetSets: number
  alternativeExerciseIds: string[]
  defaultExerciseId: string
}

/** Curated subset of the library for a focus week (resistance, flexibility, …). */
export interface Programme {
  id: string
  name: string
  focus: string
  description: string
  color: string
  order: number
  exerciseIds: string[]
  /** Weekly set targets while this programme is active; missing slots → 0. */
  slotTargets: Record<string, number>
  cardioMinutes?: number
  mobilityDays?: number
  strengthDays?: number
  /** User-created programmes stored in Dexie. */
  custom?: boolean
}

export interface WeekPlan {
  weekStartLocal: string
  slotTargets: Record<string, number>
  cardioMinutes: number
  mobilityDays: number
  strengthDays: number
  /** Separate boosted-track targets — do not share progress with standard. */
  boostedSlotTargets: Record<string, number>
  boostedCardioMinutes: number
  boostedMobilityDays: number
  boostedStrengthDays: number
  /** Active programme for this week. */
  programmeId?: string
  /** @deprecated Prefer programmeId — kept for older local data. */
  systemId?: string
}

export interface Block {
  id: string
  type: BlockType
  exerciseIds: string[]
  plannedRounds: number
  order: number
}

export interface Session {
  id: string
  startedAt: string
  endedAt: string | null
  status: SessionStatus
  /** Set while status is paused; cleared on resume (also shifts startedAt). */
  pausedAt?: string | null
  blocks: Block[]
  notes: string
}

export interface SetLog {
  id: string
  sessionId: string
  blockId: string
  exerciseId: string
  slotId: string | null
  localDate: string
  timestamp: string
  roundIndex: number
  reps: number | null
  weightKg: number | null
  weightMode: WeightMode
  durationSeconds: number | null
  warmup: boolean
  difficulty: Difficulty | null
  notes: string
  deleted: boolean
  /** Defaults to standard when missing (older backups). */
  track: ProgressTrack
}

export interface ActivityLog {
  id: string
  type: ActivityType
  localDate: string
  durationMinutes: number
  intensity: string | null
  exerciseId: string | null
  notes: string
  /** Defaults to standard when missing (older backups). */
  track: ProgressTrack
}

export interface Settings {
  id: 'settings'
  schemaVersion: number
  units: 'kg' | 'lb'
  onboardingPreset: OnboardingPreset
  onboardingComplete: boolean
  /** When on, Today shows extended/boost exercise recommendations. */
  boostedEnabled: boolean
  /** Global: show reps/load/equipment details on exercise rows. */
  showDetails: boolean
  theme: ThemeMode
  restTimerDefaultSeconds: number
}

export function applyTheme(theme: ThemeMode) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  root.style.colorScheme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f2f3ee' : '#101110')
}

/** Default boosted-track week meta (independent of standard). */
export const BOOSTED_WEEK = {
  cardioMinutes: 90,
  mobilityDays: 7,
  strengthDays: 3,
} as const

export function logTrack(log: { track?: ProgressTrack | null }): ProgressTrack {
  return log.track === 'boosted' ? 'boosted' : 'standard'
}

export interface BackupPayload {
  schemaVersion: number
  exportedAt: string
  exercises: Exercise[]
  guides: ExerciseGuide[]
  slots: Slot[]
  weekPlans: WeekPlan[]
  sessions: Session[]
  setLogs: SetLog[]
  activityLogs: ActivityLog[]
  settings: Settings
  programmes?: Programme[]
}

export interface SlotProgress {
  slotId: string
  completed: number
  target: number
  excess: number
  percent: number
  contributions: Record<string, number>
}

export interface WeekProgress {
  weekStartLocal: string
  slots: SlotProgress[]
  categoryScores: Record<string, number>
  strengthCoverage: number
  cardioMinutes: number
  cardioTarget: number
  mobilityDays: number
  mobilityTarget: number
  strengthDays: number
  strengthDaysTarget: number
}

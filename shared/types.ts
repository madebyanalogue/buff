export type TrackingType = 'sets_reps' | 'duration' | 'reps_only' | 'bodyweight'
export type WeightMode = 'per_dumbbell' | 'total_barbell' | 'machine_stack' | 'bodyweight'
export type SlotCategory = 'strength' | 'core' | 'carry' | 'balance' | 'mobility' | 'cardio'
export type BlockType = 'straight' | 'superset' | 'triset' | 'giant' | 'circuit'
export type SessionStatus = 'active' | 'paused' | 'finished'
export type Difficulty = 'easy' | 'comfortable' | 'challenging' | 'too_difficult'
export type ActivityType = 'cardio' | 'mobility' | 'sit_break'
export type MediaType = 'article' | 'video' | 'page'
export type OnboardingPreset = 'reduced' | 'full'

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

export interface WeekPlan {
  weekStartLocal: string
  slotTargets: Record<string, number>
  cardioMinutes: number
  mobilityDays: number
  strengthDays: number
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
}

export interface ActivityLog {
  id: string
  type: ActivityType
  localDate: string
  durationMinutes: number
  intensity: string | null
  exerciseId: string | null
  notes: string
}

export interface Settings {
  id: 'settings'
  schemaVersion: number
  units: 'kg' | 'lb'
  onboardingPreset: OnboardingPreset
  onboardingComplete: boolean
  restTimerDefaultSeconds: number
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

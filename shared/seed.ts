import type { Exercise, ExerciseGuide, Slot, WeekPlan, Settings } from './types'
import { scaleTargets } from './progress'
import { weekStartMonday } from './dates'
import { DEFAULT_PROGRAMME_ID, getProgramme, slotTargetsForProgramme } from './programmes'

const VERIFIED = '2026-03-16'

function guide(
  exerciseId: string,
  partial: Omit<ExerciseGuide, 'id' | 'exerciseId'>,
): ExerciseGuide {
  return {
    id: `guide-${exerciseId}`,
    exerciseId,
    ...partial,
  }
}

/** Starter library — editable defaults, not a clinical prescription. */
export function buildSeed(preset: 'reduced' | 'full' = 'reduced'): {
  exercises: Exercise[]
  guides: ExerciseGuide[]
  slots: Slot[]
  weekPlan: WeekPlan
  settings: Settings
} {
  const slots: Slot[] = [
    { id: 'slot-knee', name: 'Knee dominant', category: 'strength', targetSets: 4, defaultExerciseId: 'ex-goblet-squat', alternativeExerciseIds: ['ex-sit-to-stand', 'ex-leg-press', 'ex-step-up'] },
    { id: 'slot-hip-ext', name: 'Hip extension', category: 'strength', targetSets: 4, defaultExerciseId: 'ex-glute-bridge', alternativeExerciseIds: ['ex-hip-thrust'] },
    { id: 'slot-ham', name: 'Hamstrings', category: 'strength', targetSets: 2, defaultExerciseId: 'ex-seated-ham-curl', alternativeExerciseIds: ['ex-lying-ham-curl'] },
    { id: 'slot-h-pull', name: 'Horizontal pull', category: 'strength', targetSets: 4, defaultExerciseId: 'ex-chest-supported-row', alternativeExerciseIds: ['ex-seated-cable-row'] },
    { id: 'slot-v-pull', name: 'Vertical pull', category: 'strength', targetSets: 2, defaultExerciseId: 'ex-lat-pulldown', alternativeExerciseIds: ['ex-assisted-pullup'] },
    { id: 'slot-h-push', name: 'Horizontal push', category: 'strength', targetSets: 4, defaultExerciseId: 'ex-machine-chest-press', alternativeExerciseIds: ['ex-db-bench'] },
    { id: 'slot-v-push', name: 'Vertical push', category: 'strength', targetSets: 2, defaultExerciseId: 'ex-machine-shoulder-press', alternativeExerciseIds: ['ex-landmine-press'] },
    { id: 'slot-curl', name: 'Elbow flexion', category: 'strength', targetSets: 2, defaultExerciseId: 'ex-db-curl', alternativeExerciseIds: ['ex-cable-curl'] },
    { id: 'slot-tricep', name: 'Elbow extension', category: 'strength', targetSets: 0, defaultExerciseId: 'ex-tricep-pushdown', alternativeExerciseIds: [] },
    { id: 'slot-core-ctrl', name: 'Core control', category: 'core', targetSets: 4, defaultExerciseId: 'ex-dead-bug', alternativeExerciseIds: ['ex-bird-dog'] },
    { id: 'slot-anti-rot', name: 'Core anti-rotation', category: 'core', targetSets: 2, defaultExerciseId: 'ex-pallof', alternativeExerciseIds: ['ex-side-plank'] },
    { id: 'slot-carry', name: 'Carry', category: 'carry', targetSets: 0, defaultExerciseId: 'ex-farmers-carry', alternativeExerciseIds: [] },
    { id: 'slot-balance', name: 'Balance', category: 'balance', targetSets: 2, defaultExerciseId: 'ex-single-leg-balance', alternativeExerciseIds: ['ex-tandem-stance'] },
  ]

  const exercises: Exercise[] = [
    ex('ex-goblet-squat', 'Goblet squat', 'slot-knee', 'dumbbell', 'sets_reps', 8, 12, 'per_dumbbell', 'lift'),
    ex('ex-sit-to-stand', 'Sit-to-stand', 'slot-knee', 'bodyweight', 'bodyweight', 8, 12, 'bodyweight', 'lift'),
    ex('ex-leg-press', 'Leg press', 'slot-knee', 'machine', 'sets_reps', 8, 12, 'machine_stack', 'lift'),
    ex('ex-step-up', 'Step-up', 'slot-knee', 'bodyweight / dumbbell', 'sets_reps', 8, 12, 'per_dumbbell', 'lift', true),
    ex('ex-glute-bridge', 'Glute bridge', 'slot-hip-ext', 'bodyweight', 'bodyweight', 10, 15, 'bodyweight', 'lift'),
    ex('ex-hip-thrust', 'Supported hip thrust', 'slot-hip-ext', 'bench / bodyweight', 'bodyweight', 10, 15, 'bodyweight', 'lift'),
    ex('ex-seated-ham-curl', 'Seated hamstring curl', 'slot-ham', 'machine', 'sets_reps', 10, 12, 'machine_stack', 'lift'),
    ex('ex-lying-ham-curl', 'Lying hamstring curl', 'slot-ham', 'machine', 'sets_reps', 10, 12, 'machine_stack', 'lift'),
    ex('ex-chest-supported-row', 'Chest-supported row', 'slot-h-pull', 'machine / dumbbell', 'sets_reps', 8, 12, 'per_dumbbell', 'lift'),
    ex('ex-seated-cable-row', 'Seated cable row', 'slot-h-pull', 'cable', 'sets_reps', 8, 12, 'machine_stack', 'lift'),
    ex('ex-lat-pulldown', 'Lat pulldown', 'slot-v-pull', 'cable', 'sets_reps', 8, 12, 'machine_stack', 'lift'),
    ex('ex-assisted-pullup', 'Assisted pull-up', 'slot-v-pull', 'machine', 'sets_reps', 8, 12, 'machine_stack', 'lift'),
    ex('ex-machine-chest-press', 'Machine chest press', 'slot-h-push', 'machine', 'sets_reps', 8, 12, 'machine_stack', 'lift'),
    ex('ex-db-bench', 'Dumbbell bench press', 'slot-h-push', 'dumbbell', 'sets_reps', 8, 12, 'per_dumbbell', 'lift'),
    ex('ex-machine-shoulder-press', 'Machine shoulder press', 'slot-v-push', 'machine', 'sets_reps', 8, 12, 'machine_stack', 'lift'),
    ex('ex-landmine-press', 'Landmine press', 'slot-v-push', 'barbell', 'sets_reps', 8, 12, 'total_barbell', 'lift', true),
    ex('ex-db-curl', 'Dumbbell bicep curl', 'slot-curl', 'dumbbell', 'sets_reps', 10, 12, 'per_dumbbell', 'lift'),
    ex('ex-cable-curl', 'Cable curl', 'slot-curl', 'cable', 'sets_reps', 10, 12, 'machine_stack', 'lift'),
    ex('ex-tricep-pushdown', 'Cable tricep pushdown', 'slot-tricep', 'cable', 'sets_reps', 10, 12, 'machine_stack', 'lift'),
    ex('ex-dead-bug', 'Dead bug', 'slot-core-ctrl', 'bodyweight', 'reps_only', 6, 8, 'bodyweight', 'core', true),
    ex('ex-bird-dog', 'Bird dog', 'slot-core-ctrl', 'bodyweight', 'reps_only', 6, 8, 'bodyweight', 'core', true),
    ex('ex-pallof', 'Pallof press', 'slot-anti-rot', 'cable / band', 'sets_reps', 8, 12, 'machine_stack', 'core', true),
    ex('ex-side-plank', 'Modified side plank', 'slot-anti-rot', 'bodyweight', 'duration', null, null, 'bodyweight', 'core', true),
    ex('ex-farmers-carry', "Farmer's carry", 'slot-carry', 'dumbbell / kettlebell', 'duration', null, null, 'per_dumbbell', 'lift'),
    ex('ex-single-leg-balance', 'Supported single-leg balance', 'slot-balance', 'bodyweight', 'duration', null, null, 'bodyweight', 'balance', true),
    ex('ex-tandem-stance', 'Tandem stance', 'slot-balance', 'bodyweight', 'duration', null, null, 'bodyweight', 'balance'),
    // Mobility
    ex('ex-cat-cow', 'Cat-cow', null, 'floor', 'duration', null, null, 'bodyweight', 'mobility'),
    ex('ex-thoracic-rot', 'Thoracic rotation', null, 'floor', 'reps_only', 6, 10, 'bodyweight', 'mobility', true),
    ex('ex-hip-flexor', 'Hip flexor stretch', null, 'floor', 'duration', null, null, 'bodyweight', 'mobility', true),
    ex('ex-9090', '90/90 hip rotation', null, 'floor', 'duration', null, null, 'bodyweight', 'mobility'),
    ex('ex-wall-slides', 'Wall slides', null, 'wall', 'reps_only', 8, 12, 'bodyweight', 'mobility'),
    ex('ex-ankle-mob', 'Ankle mobility', null, 'floor / wall', 'reps_only', 8, 12, 'bodyweight', 'mobility', true),
    ex('ex-chest-stretch', 'Chest stretch', null, 'wall / doorway', 'duration', null, null, 'bodyweight', 'mobility'),
    // Cardio
    ex('ex-walk', 'Walking', null, 'none', 'duration', null, null, 'bodyweight', 'cardio'),
    ex('ex-cycle', 'Cycling', null, 'bike', 'duration', null, null, 'bodyweight', 'cardio'),
    ex('ex-elliptical', 'Elliptical', null, 'machine', 'duration', null, null, 'bodyweight', 'cardio'),
    // Optional later entry (library only, not a default target)
    ex('ex-rdl', 'Romanian deadlift', null, 'dumbbell / barbell', 'sets_reps', 6, 10, 'total_barbell', 'lift', false, false),
  ]

  const guides = exercises.map((e) => buildGuideFor(e.id, e.name))

  const fullTargets: Record<string, number> = {}
  for (const s of slots) fullTargets[s.id] = s.targetSets
  const starter = getProgramme(DEFAULT_PROGRAMME_ID)
  const programmeTargets = slotTargetsForProgramme(starter, slots)
  const slotTargets = scaleTargets(programmeTargets, preset)

  const weekPlan: WeekPlan = {
    weekStartLocal: weekStartMonday(),
    slotTargets,
    cardioMinutes: starter.cardioMinutes ?? 60,
    mobilityDays: starter.mobilityDays ?? 5,
    strengthDays: starter.strengthDays ?? 2,
    boostedSlotTargets: { ...fullTargets },
    boostedCardioMinutes: 90,
    boostedMobilityDays: 7,
    boostedStrengthDays: 3,
    programmeId: DEFAULT_PROGRAMME_ID,
    systemId: DEFAULT_PROGRAMME_ID,
  }

  const settings: Settings = {
    id: 'settings',
    schemaVersion: 1,
    units: 'kg',
    onboardingPreset: preset,
    onboardingComplete: true,
    boostedEnabled: false,
    showDetails: false,
    theme: 'dark',
    restTimerDefaultSeconds: 90,
  }

  return { exercises, guides, slots, weekPlan, settings }
}

function ex(
  id: string,
  name: string,
  slotId: string | null,
  equipment: string,
  trackingType: Exercise['trackingType'],
  repMin: number | null,
  repMax: number | null,
  weightMode: Exercise['weightMode'],
  movement: Exercise['movement'],
  unilateral = false,
  enabled = true,
): Exercise {
  return {
    id,
    name,
    slotId,
    equipment,
    trackingType,
    repMin,
    repMax,
    currentWeightKg: null,
    weightStepKg: weightMode === 'machine_stack' ? 2.5 : 2,
    weightMode,
    enabled,
    notes: '',
    guideId: `guide-${id}`,
    unilateral,
    movement,
  }
}

function buildGuideFor(exerciseId: string, name: string): ExerciseGuide {
  const common = GUIDES[exerciseId]
  if (common) return guide(exerciseId, common)

  return guide(exerciseId, {
    equipment: 'As listed',
    setup: `Set up for ${name} in a controlled, supported position.`,
    cues: [
      'Move through a comfortable range.',
      'Keep ribs stacked over pelvis.',
      'Stop if symptoms worsen.',
      'Leave repetitions in reserve.',
    ],
    commonMistakes: ['Rushing reps', 'Holding breath', 'Pushing into pain'],
    breathing: 'Exhale on effort; avoid breath-holding.',
    alternativeExerciseIds: [],
    safetyNote: 'Seek clinician advice for persistent or limiting back pain. Stop movements that worsen symptoms.',
    sources: [],
  })
}

type GuideBody = Omit<ExerciseGuide, 'id' | 'exerciseId'>

const GUIDES: Record<string, GuideBody> = {
  'ex-goblet-squat': {
    equipment: 'Dumbbell or kettlebell',
    setup: 'Hold weight at chest. Feet about shoulder-width. Brace lightly.',
    cues: [
      'Sit hips back and down to a comfortable depth.',
      'Keep heels grounded.',
      'Knees track over mid-foot.',
      'Stand tall without hyperextending the low back.',
    ],
    commonMistakes: ['Collapsing torso forward', 'Heels lifting', 'Diving into depth that pinches'],
    breathing: 'Inhale to lower; exhale to stand.',
    alternativeExerciseIds: ['ex-sit-to-stand', 'ex-leg-press', 'ex-step-up'],
    safetyNote: 'Use a depth that feels comfortable. Skip if squatting aggravates symptoms.',
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/41/goblet-squat/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-sit-to-stand': {
    equipment: 'Chair',
    setup: 'Sit near the front of a stable chair. Feet flat.',
    cues: ['Lean slightly forward', 'Drive through heels to stand', 'Control the sit-down', 'Use hands only as needed'],
    commonMistakes: ['Plopping into the seat', 'Feet too far forward'],
    breathing: 'Exhale to stand.',
    alternativeExerciseIds: ['ex-goblet-squat'],
    safetyNote: null,
    sources: [
      { name: 'NHS – Sitting exercises', url: 'https://www.nhs.uk/live-well/exercise/sitting-exercises/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-leg-press': {
    equipment: 'Leg press machine',
    setup: 'Seat adjusted so knees start bent comfortably. Feet mid-platform.',
    cues: ['Press evenly through mid-foot', 'Stop short of locking out harshly', 'Keep low back against pad', 'Control the return'],
    commonMistakes: ['Rounding low back at bottom', 'Knees caving in'],
    breathing: 'Exhale on press.',
    alternativeExerciseIds: ['ex-goblet-squat'],
    safetyNote: 'Avoid depth that lifts the pelvis off the pad.',
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/51/leg-press/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-step-up': {
    equipment: 'Low stable step; optional light dumbbells',
    setup: 'Place whole foot on a low box. Hold support if needed.',
    cues: ['Drive through the raised foot', 'Stand tall without leaning', 'Control the descent', 'Switch sides evenly'],
    commonMistakes: ['Pushing off the rear foot', 'Using a step that is too high'],
    breathing: 'Exhale to step up.',
    alternativeExerciseIds: ['ex-sit-to-stand'],
    safetyNote: 'Start low. Hold a rail if balance is uncertain.',
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/135/step-up/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-glute-bridge': {
    equipment: 'Floor mat',
    setup: 'Lie on back, knees bent, feet flat hip-width.',
    cues: ['Press through heels to lift hips', 'Squeeze glutes at top', 'Keep ribs down', 'Lower with control'],
    commonMistakes: ['Overarching low back', 'Pushing from toes'],
    breathing: 'Exhale to lift.',
    alternativeExerciseIds: ['ex-hip-thrust'],
    safetyNote: 'Keep range modest if the low back complains.',
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/47/glute-bridge/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-hip-thrust': {
    equipment: 'Bench and optional pad',
    setup: 'Upper back supported on bench. Feet flat. Chin tucked lightly.',
    cues: ['Drive hips up through heels', 'Pause briefly at top', 'Avoid flaring ribs', 'Lower under control'],
    commonMistakes: ['Pushing into lumbar extension', 'Feet too far forward'],
    breathing: 'Exhale to thrust.',
    alternativeExerciseIds: ['ex-glute-bridge'],
    safetyNote: 'Prefer bodyweight or light load initially.',
    sources: [],
  },
  'ex-seated-ham-curl': {
    equipment: 'Seated hamstring curl machine',
    setup: 'Pad on lower legs. Seat adjusted so knees align with pivot.',
    cues: ['Curl heels toward glutes', 'Control the return', 'Keep hips settled', 'Stop short of pain'],
    commonMistakes: ['Lifting hips', 'Using momentum'],
    breathing: 'Exhale on curl.',
    alternativeExerciseIds: ['ex-lying-ham-curl'],
    safetyNote: null,
    sources: [],
  },
  'ex-lying-ham-curl': {
    equipment: 'Lying hamstring curl machine',
    setup: 'Lie prone with pad on lower calves. Hips flush to pad.',
    cues: ['Curl without yanking', 'Keep hips down', 'Full controlled return', 'Even tempo'],
    commonMistakes: ['Hips rising', 'Hyperextending lumbar spine'],
    breathing: 'Exhale on curl.',
    alternativeExerciseIds: ['ex-seated-ham-curl'],
    safetyNote: null,
    sources: [],
  },
  'ex-chest-supported-row': {
    equipment: 'Chest-supported row machine or incline bench + dumbbells',
    setup: 'Chest on pad. Arms hang free. Neutral grip if available.',
    cues: ['Pull elbows toward hips', 'Squeeze shoulder blades lightly', 'Avoid shrugging', 'Lower with control'],
    commonMistakes: ['Yanking the weight', 'Rounding upper back aggressively'],
    breathing: 'Exhale on pull.',
    alternativeExerciseIds: ['ex-seated-cable-row'],
    safetyNote: 'Chest support reduces spinal load — prefer this early on.',
    sources: [],
  },
  'ex-seated-cable-row': {
    equipment: 'Cable row station',
    setup: 'Seated with slight knee bend. Tall torso.',
    cues: ['Pull handle to lower ribs', 'Keep shoulders down', 'Pause briefly', 'Reach forward without collapsing'],
    commonMistakes: ['Rocking torso', 'Shrugging'],
    breathing: 'Exhale on pull.',
    alternativeExerciseIds: ['ex-chest-supported-row'],
    safetyNote: null,
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/158/seated-row/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-lat-pulldown': {
    equipment: 'Lat pulldown machine',
    setup: 'Thighs secured. Grip slightly wider than shoulders.',
    cues: ['Pull bar to upper chest', 'Drive elbows down', 'Keep chest tall', 'Control the ascent'],
    commonMistakes: ['Pulling behind the neck', 'Using momentum'],
    breathing: 'Exhale on pull.',
    alternativeExerciseIds: ['ex-assisted-pullup'],
    safetyNote: null,
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/35/lat-pulldown/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-assisted-pullup': {
    equipment: 'Assisted pull-up machine',
    setup: 'Knees or feet on assist pad. Hands on handles.',
    cues: ['Pull chest toward bar', 'Lower fully with control', 'Avoid swinging', 'Choose assist that allows clean reps'],
    commonMistakes: ['Kipping', 'Partial range only'],
    breathing: 'Exhale on pull.',
    alternativeExerciseIds: ['ex-lat-pulldown'],
    safetyNote: null,
    sources: [],
  },
  'ex-machine-chest-press': {
    equipment: 'Chest press machine',
    setup: 'Handles at mid-chest. Back against pad.',
    cues: ['Press until arms nearly straight', 'Keep shoulders set', 'Control the return', 'Avoid shrugging'],
    commonMistakes: ['Flaring elbows excessively', 'Lifting off the pad'],
    breathing: 'Exhale on press.',
    alternativeExerciseIds: ['ex-db-bench'],
    safetyNote: null,
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/22/chest-press/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-db-bench': {
    equipment: 'Dumbbells and flat bench',
    setup: 'Feet planted. Dumbbells at chest. Wrists stacked.',
    cues: ['Press up evenly', 'Lower to a comfortable depth', 'Keep ribs down', 'Soft lockout'],
    commonMistakes: ['Bouncing off chest', 'Arching excessively'],
    breathing: 'Exhale on press.',
    alternativeExerciseIds: ['ex-machine-chest-press'],
    safetyNote: null,
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/16/dumbbell-bench-press/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-machine-shoulder-press': {
    equipment: 'Shoulder press machine',
    setup: 'Handles near shoulder height. Back supported.',
    cues: ['Press overhead without shrugging', 'Keep neck long', 'Lower to shoulder height', 'Stay within comfort'],
    commonMistakes: ['Flaring ribs', 'Locking out harshly'],
    breathing: 'Exhale on press.',
    alternativeExerciseIds: ['ex-landmine-press'],
    safetyNote: 'Reduce range if shoulders feel pinched.',
    sources: [],
  },
  'ex-landmine-press': {
    equipment: 'Landmine / angled barbell',
    setup: 'Hold end of bar at shoulder. Staggered stance optional.',
    cues: ['Press forward and up on an arc', 'Keep ribs stacked', 'Switch sides', 'Use a load you can control'],
    commonMistakes: ['Leaning into lumbar extension', 'Twisting torso excessively'],
    breathing: 'Exhale on press.',
    alternativeExerciseIds: ['ex-machine-shoulder-press'],
    safetyNote: null,
    sources: [],
  },
  'ex-db-curl': {
    equipment: 'Dumbbells',
    setup: 'Standing or seated. Arms at sides. Soft elbows.',
    cues: ['Curl without swinging', 'Keep elbows near torso', 'Lower fully', 'Even tempo both sides'],
    commonMistakes: ['Using momentum', 'Shrugging'],
    breathing: 'Exhale on curl.',
    alternativeExerciseIds: ['ex-cable-curl'],
    safetyNote: null,
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/12/dumbbell-biceps-curl/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-cable-curl': {
    equipment: 'Cable machine with bar or handles',
    setup: 'Low pulley. Elbows fixed at sides.',
    cues: ['Curl handles up', 'Squeeze briefly', 'Control the eccentric', 'Avoid leaning back'],
    commonMistakes: ['Rocking hips', 'Partial range'],
    breathing: 'Exhale on curl.',
    alternativeExerciseIds: ['ex-db-curl'],
    safetyNote: null,
    sources: [],
  },
  'ex-tricep-pushdown': {
    equipment: 'Cable with rope or bar',
    setup: 'Elbows pinned to sides. Soft knees.',
    cues: ['Extend elbows fully without locking harshly', 'Keep shoulders quiet', 'Control the return', 'Ribs down'],
    commonMistakes: ['Flaring elbows', 'Leaning into the cable'],
    breathing: 'Exhale on pushdown.',
    alternativeExerciseIds: [],
    safetyNote: null,
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/44/triceps-pushdown/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-dead-bug': {
    equipment: 'Floor mat',
    setup: 'On back. Arms up. Knees bent over hips. Low back gently pressed down.',
    cues: ['Extend opposite arm and leg', 'Keep low back quiet', 'Return and switch', 'Move slowly'],
    commonMistakes: ['Arching low back', 'Rushing', 'Holding breath'],
    breathing: 'Exhale as limbs extend.',
    alternativeExerciseIds: ['ex-bird-dog'],
    safetyNote: 'Reduce range if the back lifts off the floor.',
    sources: [
      { name: 'NHS – Flexibility exercises', url: 'https://www.nhs.uk/live-well/exercise/flexibility-exercises/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-bird-dog': {
    equipment: 'Floor mat',
    setup: 'Hands under shoulders, knees under hips.',
    cues: ['Reach opposite arm and leg', 'Keep hips level', 'Return slowly', 'Switch sides'],
    commonMistakes: ['Sagging lumbar spine', 'Rotating hips'],
    breathing: 'Exhale as you reach.',
    alternativeExerciseIds: ['ex-dead-bug'],
    safetyNote: null,
    sources: [
      { name: 'NHS – Flexibility exercises', url: 'https://www.nhs.uk/live-well/exercise/flexibility-exercises/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-pallof': {
    equipment: 'Cable or band at mid-chest height',
    setup: 'Stand side-on to anchor. Press handles straight out.',
    cues: ['Resist rotation', 'Keep hips square', 'Hold briefly', 'Return with control'],
    commonMistakes: ['Twisting with the cable', 'Shrugging'],
    breathing: 'Steady breathing; brace lightly.',
    alternativeExerciseIds: ['ex-side-plank'],
    safetyNote: null,
    sources: [],
  },
  'ex-side-plank': {
    equipment: 'Floor mat',
    setup: 'On side, knees bent (modified) or legs straight. Elbow under shoulder.',
    cues: ['Lift hips to a straight line', 'Hold comfortably', 'Keep neck long', 'Switch sides'],
    commonMistakes: ['Hips sagging', 'Rolling forward'],
    breathing: 'Steady nasal or calm breathing.',
    alternativeExerciseIds: ['ex-pallof'],
    safetyNote: 'Use the knee-supported version if needed.',
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/57/side-plank/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-farmers-carry': {
    equipment: 'Dumbbells or kettlebells',
    setup: 'Stand tall holding weights at sides.',
    cues: ['Walk with short controlled steps', 'Keep shoulders packed', 'Ribs stacked', 'Set weights down carefully'],
    commonMistakes: ['Leaning sideways', 'Shuffling too fast'],
    breathing: 'Steady breathing while walking.',
    alternativeExerciseIds: [],
    safetyNote: 'Optional. Skip if grip or back symptoms worsen.',
    sources: [],
  },
  'ex-single-leg-balance': {
    equipment: 'Stable surface; wall or chair for support',
    setup: 'Stand near support. Soften stance knee.',
    cues: ['Lift one foot slightly', 'Hold posture tall', 'Light fingertip support as needed', 'Switch sides'],
    commonMistakes: ['Locking the knee', 'Holding breath'],
    breathing: 'Calm steady breaths.',
    alternativeExerciseIds: ['ex-tandem-stance'],
    safetyNote: null,
    sources: [
      { name: 'NHS – Balance exercises', url: 'https://www.nhs.uk/live-well/exercise/balance-exercises/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-tandem-stance': {
    equipment: 'Floor; wall support optional',
    setup: 'Place one foot directly in front of the other.',
    cues: ['Stand tall', 'Use wall lightly if needed', 'Hold steadily', 'Switch lead foot'],
    commonMistakes: ['Looking down excessively', 'Rigid breath-holding'],
    breathing: 'Calm breathing.',
    alternativeExerciseIds: ['ex-single-leg-balance'],
    safetyNote: null,
    sources: [
      { name: 'NHS – Balance exercises', url: 'https://www.nhs.uk/live-well/exercise/balance-exercises/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-cat-cow': {
    equipment: 'Floor mat',
    setup: 'Hands under shoulders, knees under hips.',
    cues: ['Round spine gently on exhale', 'Neutral or mild extension on inhale', 'Move slowly', 'Stay comfortable'],
    commonMistakes: ['Forcing end ranges', 'Neck straining'],
    breathing: 'Coordinate breath with movement.',
    alternativeExerciseIds: [],
    safetyNote: 'Keep ranges gentle.',
    sources: [
      { name: 'NHS – Flexibility exercises', url: 'https://www.nhs.uk/live-well/exercise/flexibility-exercises/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-thoracic-rot': {
    equipment: 'Floor mat',
    setup: 'Side-lying or seated. Support head if needed.',
    cues: ['Rotate upper back slowly', 'Keep hips quiet', 'Stop before pain', 'Both directions'],
    commonMistakes: ['Twisting from the low back', 'Forcing rotation'],
    breathing: 'Exhale into the rotation.',
    alternativeExerciseIds: [],
    safetyNote: null,
    sources: [],
  },
  'ex-hip-flexor': {
    equipment: 'Floor mat or kneeling pad',
    setup: 'Half-kneeling. Rear knee down. Tall torso.',
    cues: ['Gentle forward shift', 'Squeeze rear glute lightly', 'Keep ribs down', 'Switch sides'],
    commonMistakes: ['Dumping into lumbar extension', 'Aggressive stretch'],
    breathing: 'Slow exhales into the stretch.',
    alternativeExerciseIds: [],
    safetyNote: 'Keep it mild — stretch should not pinch the front of the hip.',
    sources: [],
  },
  'ex-9090': {
    equipment: 'Floor mat',
    setup: 'Sit with both knees bent ~90°. Support with hands as needed.',
    cues: ['Sit tall', 'Gently rotate between sides if comfortable', 'Use hands for support', 'Stay pain-free'],
    commonMistakes: ['Forcing the knees down', 'Rounding aggressively'],
    breathing: 'Calm breathing.',
    alternativeExerciseIds: [],
    safetyNote: null,
    sources: [],
  },
  'ex-wall-slides': {
    equipment: 'Wall',
    setup: 'Back against wall. Arms in goal-post position if comfortable.',
    cues: ['Slide arms up and down the wall', 'Keep contact where possible', 'Avoid shrugging', 'Reduce range if shoulders pinch'],
    commonMistakes: ['Arching low back off wall', 'Forcing overhead'],
    breathing: 'Exhale as arms rise.',
    alternativeExerciseIds: [],
    safetyNote: null,
    sources: [],
  },
  'ex-ankle-mob': {
    equipment: 'Wall or sturdy surface',
    setup: 'Face wall in a short lunge. Front knee tracks over mid-foot.',
    cues: ['Drive knee gently toward wall', 'Keep heel down', 'Switch sides', 'Stay pain-free'],
    commonMistakes: ['Knee collapsing inward', 'Heel lifting'],
    breathing: 'Steady breathing.',
    alternativeExerciseIds: [],
    safetyNote: null,
    sources: [],
  },
  'ex-chest-stretch': {
    equipment: 'Doorway or wall',
    setup: 'Forearm on frame at roughly shoulder height.',
    cues: ['Step through gently', 'Feel stretch across chest', 'Keep ribs down', 'Switch sides'],
    commonMistakes: ['Over-rotating', 'Holding breath'],
    breathing: 'Slow exhales.',
    alternativeExerciseIds: [],
    safetyNote: null,
    sources: [],
  },
  'ex-walk': {
    equipment: 'None',
    setup: 'Comfortable shoes. Flat route preferred to start.',
    cues: ['Easy conversational pace', 'Tall posture', 'Build duration gradually', 'Break up sitting'],
    commonMistakes: ['Starting too hard', 'Ignoring footwear comfort'],
    breathing: 'Natural rhythm.',
    alternativeExerciseIds: ['ex-cycle', 'ex-elliptical'],
    safetyNote: null,
    sources: [
      { name: 'NHS – Physical activity guidelines (19–64)', url: 'https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
  'ex-cycle': {
    equipment: 'Bike or stationary bike',
    setup: 'Seat height allows soft knee bend at bottom.',
    cues: ['Steady cadence', 'Light-moderate effort', 'Upright posture', 'Build minutes over weeks'],
    commonMistakes: ['Seat too low', 'Grinding a hard gear'],
    breathing: 'Natural rhythm.',
    alternativeExerciseIds: ['ex-walk'],
    safetyNote: null,
    sources: [
      { name: 'NHS – Cycling', url: 'https://www.nhs.uk/live-well/exercise/bicycle-riding-for-beginners/', mediaType: 'page', verifiedAt: null },
    ],
  },
  'ex-elliptical': {
    equipment: 'Elliptical machine',
    setup: 'Light resistance. Hands on rails lightly.',
    cues: ['Smooth stride', 'Upright torso', 'Moderate effort', 'Log total minutes'],
    commonMistakes: ['Leaning hard on rails', 'Too much resistance early'],
    breathing: 'Natural rhythm.',
    alternativeExerciseIds: ['ex-walk'],
    safetyNote: null,
    sources: [],
  },
  'ex-rdl': {
    equipment: 'Dumbbells or barbell',
    setup: 'Soft knees. Weights at thighs. Brace lightly.',
    cues: ['Hinge hips back', 'Keep bar close', 'Feel hamstrings', 'Stand by driving hips forward'],
    commonMistakes: ['Rounding the back', 'Squatting instead of hinging'],
    breathing: 'Inhale to hinge; exhale to stand.',
    alternativeExerciseIds: ['ex-glute-bridge'],
    safetyNote: 'Optional later entry — not a default target. Prefer supported hip work first if the low back is sensitive.',
    sources: [
      { name: 'ACE Exercise Library', url: 'https://www.acefitness.org/resources/everyone/exercise-library/48/romanian-deadlift/', mediaType: 'page', verifiedAt: VERIFIED },
    ],
  },
}

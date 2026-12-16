<script setup lang="ts">
import { CATEGORY_COLOR, CATEGORY_LABEL, CATEGORY_ORDER } from '../../shared/categories'
import { formatDisplayDate, toLocalDateKey, weekNumber } from '../../shared/dates'

const buff = useBuffStore()
const today = toLocalDateKey()
const guideExercise = ref<string | null>(null)

const progress = computed(() => buff.weekProgress)
const undercovered = computed(() => buff.undercoveredSlots(12))
const undercoveredGrouped = computed(() => {
  const items = undercovered.value
  return CATEGORY_ORDER
    .map((category) => ({
      category,
      items: items.filter((i) => i.slot.category === category),
    }))
    .filter((g) => g.items.length > 0)
})
const active = computed(() => buff.activeSession)

const showOnboarding = computed(() => buff.settings && !buff.settings.onboardingComplete)

async function startOrResume() {
  if (active.value?.status === 'paused') await buff.resumeSession()
  else if (!active.value) await buff.startSession()
  navigateTo('/session')
}

async function choosePreset(preset: 'reduced' | 'full') {
  await buff.completeOnboarding(preset)
}

const sitBreakLog = computed(() =>
  buff.activityLogs.find((a) => a.type === 'sit_break' && a.localDate === today) ?? null,
)

async function toggleSitBreak() {
  if (sitBreakLog.value) {
    await buff.deleteActivity(sitBreakLog.value.id)
    return
  }
  await buff.logActivity({
    type: 'sit_break',
    localDate: today,
    durationMinutes: 2,
    intensity: null,
    exerciseId: null,
    notes: '',
  })
}

const openGuide = computed(() => {
  if (!guideExercise.value) return { exercise: null, guide: null }
  const exercise = buff.exerciseMap[guideExercise.value] ?? null
  const guide = exercise ? buff.guideMap[exercise.guideId] ?? null : null
  return { exercise, guide }
})
</script>

<template>
  <div>
    <div class="label">Week {{ weekNumber(buff.selectedWeekStart) }} · {{ formatDisplayDate(today) }}</div>
    <h1 class="page-title">Today</h1>

    <div v-if="showOnboarding" class="panel stack" style="margin-bottom:12px">
      <div class="label">Safety</div>
      <p style="margin:0">
        Seek clinician/physio advice for persistent or limiting back pain. Stop movements that worsen symptoms.
        New bladder/bowel dysfunction, saddle numbness, or bilateral leg weakness/numbness with back pain need emergency assessment.
      </p>
      <p class="muted" style="margin:0">
        Targets are design defaults, not clinical recommendations. Start easy; leave reps in reserve.
      </p>
      <div class="label">Onboarding volume</div>
      <button type="button" class="accent" @click="choosePreset('reduced')">Reduced volume (default)</button>
      <button type="button" @click="choosePreset('full')">Full starter targets</button>
    </div>

    <div class="panel stack">
      <div class="row between">
        <span class="label">Strength coverage</span>
        <span class="display accent-text">{{ Math.round(progress?.strengthCoverage ?? 0) }}%</span>
      </div>
      <MatrixProgress :value="progress?.strengthCoverage ?? 0" label="Strength coverage" />
      <div class="row between" style="align-items:flex-start;gap:12px">
        <div style="flex:1">
          <div class="label">Cardio min</div>
          <MatrixProgress
            :value="progress?.cardioMinutes ?? 0"
            :max="progress?.cardioTarget || 1"
            :cells="8"
            label="Cardio minutes"
          />
        </div>
        <div>
          <div class="label">Mobility</div>
          <DotLights
            :completed="progress?.mobilityDays ?? 0"
            :target="progress?.mobilityTarget ?? 5"
            label="Mobility days"
          />
        </div>
      </div>
    </div>

    <div class="section-title">Session</div>
    <button type="button" class="accent" style="width:100%" @click="startOrResume">
      {{ active ? (active.status === 'paused' ? 'Resume session' : 'Continue session') : 'Start session' }}
    </button>

    <div class="section-title">Under-covered</div>
    <p class="muted" style="margin-top:0">Suggestions only — no mandatory workout.</p>
    <template v-for="group in undercoveredGrouped" :key="group.category">
      <div class="cat-heading" :style="{ '--cat': CATEGORY_COLOR[group.category] }">
        {{ CATEGORY_LABEL[group.category] }}
      </div>
      <div class="stack">
        <button
          v-for="item in group.items"
          :key="item.slot.id"
          type="button"
          class="list-btn cat-rail"
          :style="{ '--cat': CATEGORY_COLOR[group.category] }"
          @click="guideExercise = item.exercise?.id ?? null"
        >
          <span>
            <span class="label">{{ item.slot.name }}</span><br>
            {{ item.exercise?.name ?? '—' }}
          </span>
          <DotLights
            :completed="item.progress.completed"
            :target="item.progress.target"
            :label="`${item.slot.name} ${item.progress.completed} of ${item.progress.target}`"
          />
        </button>
      </div>
    </template>
    <p v-if="!undercovered.length" class="muted">All active slots at target.</p>

    <div class="section-title">Sitting break</div>
    <button type="button" style="width:100%" :class="{ accent: !sitBreakLog }" @click="toggleSitBreak">
      {{ sitBreakLog ? 'Clear sitting break' : 'Log sitting break' }}
    </button>

    <ExerciseGuideSheet
      :exercise="openGuide.exercise"
      :guide="openGuide.guide"
      @close="guideExercise = null"
    />
  </div>
</template>

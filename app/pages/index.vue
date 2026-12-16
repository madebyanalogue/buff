<script setup lang="ts">
import { CATEGORY_COLOR, CATEGORY_LABEL, CATEGORY_ORDER } from '../../shared/categories'
import { formatDisplayDate, toLocalDateKey, weekNumber } from '../../shared/dates'
import { filterSlotsForProgramme, getProgramme } from '../../shared/programmes'
import type { ProgressTrack, Slot } from '../../shared/types'

const buff = useBuffStore()
const today = toLocalDateKey()
const guideExercise = ref<string | null>(null)
const showDetails = ref(false)

const progress = computed(() => buff.weekProgress)
const boostedProgress = computed(() => buff.boostedWeekProgress)
const boosted = computed(() => !!buff.settings?.boostedEnabled)
const activeProgramme = computed(() => getProgramme(buff.activeProgrammeId))

function groupSlotsForTrack(track: ProgressTrack) {
  const week = track === 'boosted' ? boostedProgress.value : progress.value
  if (!week) return []
  const programmeSlots = filterSlotsForProgramme(buff.slots, buff.activeProgrammeId)
  const items = programmeSlots
    .map((slot: Slot) => {
      const sp = week.slots.find((s) => s.slotId === slot.id)
      if (!sp || sp.target <= 0) return null
      return {
        slot,
        progress: sp,
        exercise: buff.exerciseMap[slot.defaultExerciseId] ?? null,
      }
    })
    .filter((x): x is NonNullable<typeof x> => !!x)

  return CATEGORY_ORDER
    .map((category) => ({
      category,
      items: items.filter((i) => i.slot.category === category),
    }))
    .filter((g) => g.items.length > 0)
}

const standardSlotsGrouped = computed(() => groupSlotsForTrack('standard'))
const boostedSlotsGrouped = computed(() => groupSlotsForTrack('boosted'))

async function toggleBoosted() {
  await buff.updateSettings({ boostedEnabled: !boosted.value })
}

async function logBoostedCardio() {
  const minutes = Number(window.prompt('Boosted cardio minutes', '20'))
  if (!minutes || minutes <= 0) return
  await buff.logActivity({
    type: 'cardio',
    localDate: today,
    durationMinutes: minutes,
    intensity: 'moderate',
    exerciseId: 'ex-walk',
    notes: '',
    track: 'boosted',
  })
}

async function logBoostedMobility() {
  const minutes = Number(window.prompt('Boosted mobility minutes', '8'))
  if (!minutes || minutes <= 0) return
  await buff.logActivity({
    type: 'mobility',
    localDate: today,
    durationMinutes: minutes,
    intensity: null,
    exerciseId: null,
    notes: '',
    track: 'boosted',
  })
}

const openGuide = computed(() => {
  if (!guideExercise.value) return { exercise: null, guide: null }
  const exercise = buff.exerciseMap[guideExercise.value] ?? null
  const guide = exercise ? buff.guideMap[exercise.guideId] ?? null : null
  return { exercise, guide }
})

function exerciseRepLabel(ex: { trackingType: string; repMin: number | null; repMax: number | null } | null | undefined) {
  if (!ex) return '—'
  if (ex.trackingType === 'duration') return 'Timed'
  if (ex.repMin == null && ex.repMax == null) return '—'
  if (ex.repMin != null && ex.repMax != null && ex.repMin !== ex.repMax) return `${ex.repMin}–${ex.repMax} reps`
  return `${ex.repMin ?? ex.repMax} reps`
}

function exerciseLoadLabel(ex: {
  trackingType: string
  weightMode: string
  currentWeightKg: number | null
} | null | undefined) {
  if (!ex) return '—'
  if (ex.trackingType === 'duration') return 'Hold / timed'
  if (ex.weightMode === 'bodyweight') return 'Bodyweight'
  if (ex.currentWeightKg == null) return 'Weight unset'
  return `${ex.currentWeightKg} kg`
}

function exerciseEquipmentLabel(ex: { equipment: string; guideId: string } | null | undefined) {
  if (!ex) return ''
  const fromGuide = buff.guideMap[ex.guideId]?.equipment?.trim()
  if (fromGuide && fromGuide !== 'As listed') return fromGuide
  return ex.equipment
}

function programmeLetter(name: string) {
  const match = name.match(/\b([A-D])\b/i)
  return match?.[1]?.toUpperCase() ?? ''
}
</script>

<template>
  <div class="today-page">
    <div class="label">Week {{ weekNumber(buff.selectedWeekStart) }} · {{ formatDisplayDate(today) }}</div>
    <div class="row between title-row">
      <h1 class="page-title">Today</h1>
      <span
        class="page-title programme-letter"
        :style="{ color: activeProgramme.color }"
        :aria-label="activeProgramme.name"
      >{{ programmeLetter(activeProgramme.name) }}</span>
    </div>

    <div class="row between boost-row">
      <div>
        <div class="label">Boosted</div>
        <p class="muted" style="margin:0">Separate targets and activities from the standard week</p>
      </div>
      <button
        type="button"
        class="enable-toggle"
        :class="{ on: boosted }"
        role="switch"
        :aria-checked="boosted"
        aria-label="Boosted workout"
        @click="toggleBoosted"
      >
        <span class="enable-knob" aria-hidden="true" />
      </button>
    </div>

    <SessionTimer />

    <div class="row between details-row">
      <span class="label">Details</span>
      <button
        type="button"
        class="enable-toggle"
        :class="{ on: showDetails }"
        role="switch"
        :aria-checked="showDetails"
        aria-label="Show exercise details"
        @click="showDetails = !showDetails"
      >
        <span class="enable-knob" aria-hidden="true" />
      </button>
    </div>

    <template v-for="group in standardSlotsGrouped" :key="group.category">
      <div class="cat-heading" :style="{ '--cat': CATEGORY_COLOR[group.category] }">
        {{ CATEGORY_LABEL[group.category] }}
      </div>
      <div class="stack">
        <div
          v-for="item in group.items"
          :key="item.slot.id"
          class="panel cat-rail today-card"
          :style="{ '--cat': CATEGORY_COLOR[group.category] }"
        >
          <div class="row between">
            <button
              type="button"
              class="today-card-open"
              @click="guideExercise = item.exercise?.id ?? null"
            >
              <span class="label">{{ item.slot.name }}</span>
              <span>{{ item.exercise?.name ?? '—' }}</span>
            </button>
            <DotLights
              interactive
              :completed="item.progress.completed"
              :target="item.progress.target"
              :lit-states="buff.slotLightStates(item.slot.id, item.progress.target, 'standard')"
              :label="`${item.slot.name} ${item.progress.completed} of ${item.progress.target}`"
              @toggle-light="(i) => buff.toggleSlotLight(item.slot.id, i, 'standard')"
            />
          </div>
          <template v-if="showDetails">
            <div class="today-card-meta">
              <span>{{ exerciseRepLabel(item.exercise) }}</span>
              <span>{{ exerciseLoadLabel(item.exercise) }}</span>
            </div>
            <div v-if="exerciseEquipmentLabel(item.exercise)" class="today-card-equipment">
              {{ exerciseEquipmentLabel(item.exercise) }}
            </div>
          </template>
        </div>
      </div>
    </template>
    <p v-if="!standardSlotsGrouped.length" class="muted">
      No slotted targets in {{ activeProgramme.name }}. Explore its exercises in the library.
    </p>

    <template v-if="boosted">
      <div class="panel stack boosted-panel">
        <div class="row between">
          <span class="label">Boosted strength</span>
          <span class="display accent-text">{{ Math.round(boostedProgress?.strengthCoverage ?? 0) }}%</span>
        </div>
        <DotLights
          variant="bar"
          :completed="Math.round((boostedProgress?.strengthCoverage ?? 0) / 10)"
          :target="10"
          label="Boosted strength coverage"
        />
        <div class="row between">
          <span class="label">Boosted cardio</span>
          <span class="display accent-text">{{ boostedProgress?.cardioMinutes ?? 0 }}/{{ boostedProgress?.cardioTarget ?? 90 }}</span>
        </div>
        <DotLights
          variant="bar"
          :completed="Math.min(10, Math.round(((boostedProgress?.cardioMinutes ?? 0) / (boostedProgress?.cardioTarget || 1)) * 10))"
          :target="10"
          label="Boosted cardio minutes"
        />
        <div class="row between">
          <span class="label">Boosted mobility</span>
          <span class="display accent-text">{{ boostedProgress?.mobilityDays ?? 0 }}/{{ boostedProgress?.mobilityTarget ?? 7 }}</span>
        </div>
        <DotLights
          variant="bar"
          :completed="boostedProgress?.mobilityDays ?? 0"
          :target="boostedProgress?.mobilityTarget ?? 7"
          label="Boosted mobility days"
        />
        <div class="row boost-actions">
          <button type="button" @click="logBoostedCardio">Log cardio</button>
          <button type="button" @click="logBoostedMobility">Log mobility</button>
        </div>
      </div>

      <div class="section-title">Boosted slots</div>
      <p class="muted" style="margin-top:0">Separate from standard — sets here only count toward boosted.</p>
      <template v-for="group in boostedSlotsGrouped" :key="`boost-${group.category}`">
        <div class="cat-heading" :style="{ '--cat': CATEGORY_COLOR[group.category] }">
          {{ CATEGORY_LABEL[group.category] }}
        </div>
        <div class="stack">
          <div
            v-for="item in group.items"
            :key="`boost-${item.slot.id}`"
            class="panel cat-rail today-card"
            :style="{ '--cat': CATEGORY_COLOR[group.category] }"
          >
            <div class="row between">
              <button
                type="button"
                class="today-card-open"
                @click="guideExercise = item.exercise?.id ?? null"
              >
                <span class="label">{{ item.slot.name }}</span>
                <span>{{ item.exercise?.name ?? '—' }}</span>
              </button>
              <DotLights
                interactive
                :completed="item.progress.completed"
                :target="item.progress.target"
                :lit-states="buff.slotLightStates(item.slot.id, item.progress.target, 'boosted')"
                :label="`${item.slot.name} boosted ${item.progress.completed} of ${item.progress.target}`"
                @toggle-light="(i) => buff.toggleSlotLight(item.slot.id, i, 'boosted')"
              />
            </div>
            <template v-if="showDetails">
              <div class="today-card-meta">
                <span>{{ exerciseRepLabel(item.exercise) }}</span>
                <span>{{ exerciseLoadLabel(item.exercise) }}</span>
              </div>
              <div v-if="exerciseEquipmentLabel(item.exercise)" class="today-card-equipment">
                {{ exerciseEquipmentLabel(item.exercise) }}
              </div>
            </template>
          </div>
        </div>
      </template>
      <p v-if="!boostedSlotsGrouped.length" class="muted">No boosted slot targets set.</p>
    </template>

    <ExerciseGuideSheet
      :exercise="openGuide.exercise"
      :guide="openGuide.guide"
      @close="guideExercise = null"
    />
  </div>
</template>

<style scoped>
.today-page {
  padding-bottom: 100px;
}
.title-row {
  align-items: baseline;
  gap: 12px;
}
.page-title {
  margin-bottom: 0;
}
.programme-letter {
  margin-left: auto;
  flex-shrink: 0;
  line-height: 1;
}
.boost-row {
  margin: 14px 0 10px;
  align-items: center;
  gap: 12px;
}
.boosted-panel {
  margin-top: 16px;
  margin-bottom: 4px;
}
.boost-actions {
  gap: 8px;
  flex-wrap: wrap;
}
.boost-actions button {
  flex: 1;
  min-width: 120px;
}
.details-row {
  align-items: center;
  gap: 12px;
  margin: 12px 0 4px;
}
.today-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0;
  width: 100%;
  text-align: left;
  min-height: auto;
}
.today-card-open .label {
  display: none;
}
.today-card-open {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: flex-start;
  flex: 1;
  min-width: 0;
  text-align: left;
  border: 0;
  background: transparent;
  padding: 0;
  min-height: auto;
}
.today-card-meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--rule);
  font-size: 12px;
  color: var(--muted);
}
.today-card-equipment {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--rule);
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--text);
}
.enable-toggle {
  --toggle: var(--accent);
  position: relative;
  width: 34px;
  height: 16px;
  min-width: 34px;
  min-height: 16px;
  padding: 0;
  flex-shrink: 0;
  border: 0;
  border-radius: 32px;
  background: var(--panel-2);
  transition:
    background-color 280ms cubic-bezier(0.4, 0, 0.2, 1),
    box-shadow 280ms cubic-bezier(0.4, 0, 0.2, 1);
}
.enable-toggle.on {
  background: var(--toggle-on);
}
.enable-knob {
  position: absolute;
  top: 2px;
  left: 1px;
  width: 15px;
  height: 12px;
  background: var(--toggle-knob);
  border-radius: 31px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  transition: transform 320ms cubic-bezier(0.34, 1.4, 0.64, 1);
  will-change: transform;
}
.enable-toggle.on .enable-knob {
  transform: translateX(17px);
  background: var(--toggle-knob);
}
.enable-toggle:active .enable-knob {
  width: 17px;
}
.enable-toggle.on:active .enable-knob {
  transform: translateX(15px);
}
@media (prefers-reduced-motion: reduce) {
  .enable-toggle,
  .enable-knob {
    transition: none;
  }
}
</style>

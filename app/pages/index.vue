<script setup lang="ts">
import { CATEGORY_COLOR, CATEGORY_LABEL, CATEGORY_ORDER } from '../../shared/categories'
import { formatDisplayDate, toLocalDateKey, weekNumber } from '../../shared/dates'
import { filterSlotsForProgramme, getProgramme } from '../../shared/programmes'
import type { ProgressTrack, Slot } from '../../shared/types'

const buff = useBuffStore()
const today = toLocalDateKey()
const guideExercise = ref<string | null>(null)

const progress = computed(() => buff.weekProgress)
const boostedProgress = computed(() => buff.boostedWeekProgress)
const boosted = computed(() => !!buff.settings?.boostedEnabled)
const showDetails = computed(() => !!buff.settings?.showDetails)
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

    <SessionTimer />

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
      <div class="section-title">Boost</div>
      <p class="muted boost-copy">
        Extended picks for {{ activeProgramme.name }} — extras and repeats that sit outside the core week.
      </p>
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
                :label="`${item.slot.name} boost ${item.progress.completed} of ${item.progress.target}`"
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
      <p v-if="!boostedSlotsGrouped.length" class="muted">No boost recommendations for this programme.</p>
    </template>

    <button
      type="button"
      class="boost-btn"
      :class="{ on: boosted }"
      role="switch"
      :aria-checked="boosted"
      aria-label="Boost — show extended programme exercises"
      @click="toggleBoosted"
    >
      Boost
    </button>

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
.boost-copy {
  margin: 0 0 8px;
}
.boost-btn {
  width: 100%;
  margin-top: 20px;
  min-height: var(--touch);
  border: 1px solid var(--rule);
  background: var(--panel);
  color: var(--muted);
  font-family: var(--font-display);
  font-weight: 300;
  font-size: 18px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.boost-btn.on {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 14%, var(--panel));
  color: var(--accent);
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
</style>

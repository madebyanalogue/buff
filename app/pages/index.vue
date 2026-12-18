<script setup lang="ts">
import { CATEGORY_COLOR, CATEGORY_LABEL, CATEGORY_ORDER } from '../../shared/categories'
import { filterSlotsForProgramme, programmeExerciseForSlot } from '../../shared/programmes'
import { inkForColor } from '../composables/useProgrammeInk'
import type { ProgressTrack, Slot } from '../../shared/types'

const buff = useBuffStore()
const guideExercise = ref<string | null>(null)

const progress = computed(() => buff.weekProgress)
const boostedProgress = computed(() => buff.boostedWeekProgress)
const boosted = computed(() => !!buff.settings?.boostedEnabled)
const showDetails = computed(() => !!buff.settings?.showDetails)
const activeProgramme = computed(() => buff.activeProgramme)

function groupSlotsForTrack(track: ProgressTrack) {
  const week = track === 'boosted' ? boostedProgress.value : progress.value
  if (!week) return []
  const programmeSlots = filterSlotsForProgramme(
    buff.slots,
    buff.activeProgrammeId,
    buff.customProgrammes,
  )
  const programme = buff.activeProgramme
  const items = programmeSlots
    .map((slot: Slot) => {
      const sp = week.slots.find((s) => s.slotId === slot.id)
      if (!sp || sp.target <= 0) return null
      return {
        slot,
        progress: sp,
        exercise: programmeExerciseForSlot(programme, slot, buff.exercises),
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

const allStandardCompleted = computed(() => {
  const items = standardSlotsGrouped.value.flatMap((g) => g.items)
  return items.length > 0 && items.every((item) => item.progress.completed >= item.progress.target)
})
const showBoosted = computed(() => boosted.value || allStandardCompleted.value)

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

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
}
</script>

<template>
  <div
    class="today-page"
    :style="{ '--accent': activeProgramme.color, '--accent-ink': inkForColor(activeProgramme.color) }"
  >
    <div class="row between title-row">
      <h1 class="page-title">Today</h1>
      <span
        class="page-title programme-letter"
        :style="{ color: activeProgramme.color }"
        :aria-label="activeProgramme.name"
      >{{ titleCase(activeProgramme.name) }}</span>
    </div>

    <SessionTimer />

    <div
      v-if="buff.weekPlan?.lastProgrammeUpdate && (buff.weekPlan.lastProgrammeUpdate.replaced.length || buff.weekPlan.lastProgrammeUpdate.missing.length)"
      class="panel programme-update"
    >
      <div class="row between">
        <span class="label">Programme updated</span>
        <button type="button" class="ghost" @click="buff.dismissProgrammeUpdate()">Dismiss</button>
      </div>
      <p v-if="buff.weekPlan.lastProgrammeUpdate.coverageMaintained" class="muted update-copy">
        Coverage maintained — {{ buff.weekPlan.lastProgrammeUpdate.replaced.length }} exercise{{ buff.weekPlan.lastProgrammeUpdate.replaced.length === 1 ? '' : 's' }} substituted.
      </p>
      <p v-else class="muted update-copy">
        Coverage gap — {{ buff.weekPlan.lastProgrammeUpdate.missing.length }} requirement{{ buff.weekPlan.lastProgrammeUpdate.missing.length === 1 ? '' : 's' }} need an enabled alternative.
      </p>
      <ul v-if="buff.weekPlan.lastProgrammeUpdate.replaced.length" class="update-list muted">
        <li v-for="r in buff.weekPlan.lastProgrammeUpdate.replaced" :key="r.requirementId">
          {{ buff.exerciseMap[r.fromExerciseId]?.name ?? r.fromExerciseId }}
          → {{ buff.exerciseMap[r.toExerciseId]?.name ?? r.toExerciseId }}
          ({{ r.sets }} sets)
        </li>
      </ul>
      <ul v-if="buff.weekPlan.lastProgrammeUpdate.missing.length" class="update-list muted">
        <li v-for="m in buff.weekPlan.lastProgrammeUpdate.missing" :key="m.requirementId">
          Missing: {{ buff.exerciseMap[m.preferredExerciseId]?.name ?? m.preferredExerciseId }}
          ({{ m.sets }} sets)
        </li>
      </ul>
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

    <button
      v-if="!allStandardCompleted"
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

    <template v-if="showBoosted">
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
.programme-update {
  margin-top: 10px;
  padding: 12px;
}
.update-copy {
  margin: 6px 0 0;
}
.update-list {
  margin: 8px 0 0;
  padding-left: 18px;
  font-size: 12px;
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
  letter-spacing: 0.02em;
}
.boost-copy {
  margin: 0 0 8px;
}
.boost-btn {
  width: 100%;
  margin-top: 20px;
}
.boost-btn.on {
  background: var(--accent);
  color: var(--accent-ink);
  border-color: var(--accent);
  font-weight: 600;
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
  border-top: 1px dotted color-mix(in srgb, var(--text) 20%, transparent);
  font-size: 12px;
  color: var(--muted);
}
.today-card-equipment {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dotted color-mix(in srgb, var(--text) 20%, transparent);
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--text);
}
</style>

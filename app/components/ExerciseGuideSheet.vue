<script setup lang="ts">
import { CATEGORY_COLOR, CATEGORY_LABEL, categoryFromMovement } from '../../shared/categories'
import type { Exercise, ExerciseGuide } from '../../shared/types'

type Tab = 'overview' | 'guide' | 'edit'

const props = withDefaults(defineProps<{
  exercise: Exercise | null
  guide: ExerciseGuide | null
  initialTab?: Tab
}>(), {
  initialTab: 'overview',
})

const emit = defineEmits<{ close: [] }>()
const buff = useBuffStore()
const tab = ref<Tab>(props.initialTab)

const verifiedSources = computed(() =>
  (props.guide?.sources ?? []).filter((s) => !!s.verifiedAt && !!s.url),
)

const category = computed(() => {
  const ex = props.exercise
  if (!ex) return null
  if (ex.slotId) {
    const slot = buff.slots.find((s) => s.id === ex.slotId)
    if (slot) return slot.category
  }
  return categoryFromMovement(ex.movement)
})

const catColor = computed(() => (category.value ? CATEGORY_COLOR[category.value] : undefined))

const equipmentLabel = computed(() => {
  const fromGuide = props.guide?.equipment?.trim()
  if (fromGuide && fromGuide !== 'As listed') return fromGuide
  return props.exercise?.equipment?.trim() || '—'
})

const weightDraft = ref<number | null>(null)
const editDraft = ref({
  repMin: null as number | null,
  repMax: null as number | null,
  currentWeightKg: null as number | null,
  weightStepKg: 2,
  notes: '',
  weeklySets: 0,
})

watch(
  () => props.exercise?.id,
  (id) => {
    tab.value = props.initialTab
    const ex = props.exercise
    weightDraft.value = ex?.currentWeightKg ?? null
    if (ex) {
      editDraft.value = {
        repMin: ex.repMin,
        repMax: ex.repMax,
        currentWeightKg: ex.currentWeightKg,
        weightStepKg: ex.weightStepKg,
        notes: ex.notes,
        weeklySets: ex.slotId && buff.weekPlan
          ? (buff.weekPlan.slotTargets[ex.slotId] ?? 0)
          : 0,
      }
    }
    if (!id) return
  },
  { immediate: true },
)

const repLabel = computed(() => {
  const ex = props.exercise
  if (!ex) return null
  if (ex.trackingType === 'duration') return 'Timed'
  if (ex.repMin == null && ex.repMax == null) return null
  if (ex.repMin != null && ex.repMax != null && ex.repMin !== ex.repMax) {
    return `${ex.repMin}–${ex.repMax} reps`
  }
  return `${ex.repMin ?? ex.repMax} reps`
})

const weightLabel = computed(() => {
  const ex = props.exercise
  if (!ex) return '—'
  if (ex.weightMode === 'bodyweight') return 'Bodyweight'
  if (ex.currentWeightKg == null) return 'Unset'
  return `${ex.currentWeightKg} kg`
})

function bumpWeight(dir: 1 | -1) {
  const ex = props.exercise
  if (!ex || ex.weightMode === 'bodyweight') return
  const step = ex.weightStepKg || 2
  const base = weightDraft.value ?? 0
  weightDraft.value = Math.max(0, +(base + dir * step).toFixed(2))
}

async function saveWeight() {
  const ex = props.exercise
  if (!ex || ex.weightMode === 'bodyweight') return
  await buff.updateExercise(ex.id, { currentWeightKg: weightDraft.value })
}

async function saveEdit() {
  const ex = props.exercise
  if (!ex) return
  await buff.updateExercise(ex.id, {
    repMin: editDraft.value.repMin,
    repMax: editDraft.value.repMax,
    currentWeightKg: editDraft.value.currentWeightKg,
    weightStepKg: editDraft.value.weightStepKg,
    notes: editDraft.value.notes,
  })
  if (ex.slotId) {
    await buff.updateSlotTarget(ex.slotId, Math.max(0, editDraft.value.weeklySets))
  }
  weightDraft.value = editDraft.value.currentWeightKg
  tab.value = 'overview'
}
</script>

<template>
  <Teleport to="body">
    <Transition name="sheet-fade">
      <div v-if="exercise && guide" class="sheet-backdrop" @click="emit('close')" />
    </Transition>
    <Transition name="sheet-up">
      <aside
        v-if="exercise && guide"
        class="sheet exercise-sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="exercise.name"
      >
        <div class="sheet-head row between">
          <div>
            <div class="label" :style="{ color: catColor }">
              {{ category ? CATEGORY_LABEL[category] : 'Exercise' }}
            </div>
            <h2 class="page-title sheet-title">{{ exercise.name }}</h2>
          </div>
          <button type="button" class="ghost" aria-label="Close" @click="emit('close')">Close</button>
        </div>

        <div class="sheet-body">
          <div v-show="tab === 'overview'" role="tabpanel" class="overview">
            <section class="ov-block">
              <div class="section-title">Equipment</div>
              <p class="ov-value">{{ equipmentLabel }}</p>
            </section>

            <section v-if="repLabel" class="ov-block">
              <div class="section-title">Prescription</div>
              <p class="ov-value">{{ repLabel }}</p>
            </section>

            <section class="ov-block">
              <div class="section-title">Load</div>
              <p class="ov-value">{{ weightLabel }}</p>
              <template v-if="exercise.weightMode !== 'bodyweight'">
                <div class="weight-edit">
                  <div class="row">
                    <button type="button" aria-label="Decrease weight" @click="bumpWeight(-1)">−</button>
                    <input
                      v-model.number="weightDraft"
                      type="number"
                      inputmode="decimal"
                      min="0"
                      step="any"
                      aria-label="Working weight kilograms"
                    >
                    <button type="button" aria-label="Increase weight" @click="bumpWeight(1)">+</button>
                  </div>
                  <button type="button" class="accent" style="width:100%" @click="saveWeight">Save weight</button>
                </div>
              </template>
            </section>

            <section v-if="exercise.notes" class="ov-block">
              <div class="section-title">Notes</div>
              <p class="ov-value">{{ exercise.notes }}</p>
            </section>
          </div>

          <div v-show="tab === 'guide'" role="tabpanel">
            <div class="section-title">Setup</div>
            <p>{{ guide.setup }}</p>

            <div class="section-title">Cues</div>
            <ol class="cues">
              <li v-for="(cue, i) in guide.cues" :key="i">{{ cue }}</li>
            </ol>

            <div class="section-title">Common mistakes</div>
            <ul class="cues">
              <li v-for="(m, i) in guide.commonMistakes" :key="i">{{ m }}</li>
            </ul>

            <template v-if="guide.breathing">
              <div class="section-title">Breathing</div>
              <p>{{ guide.breathing }}</p>
            </template>

            <template v-if="guide.safetyNote">
              <div class="section-title">Safety</div>
              <p class="safety">{{ guide.safetyNote }}</p>
            </template>

            <template v-if="verifiedSources.length">
              <div class="section-title">Demonstration</div>
              <p class="muted" style="margin-top:0">Requires internet. Opens externally; session state is kept.</p>
              <a
                v-for="src in verifiedSources"
                :key="src.url"
                class="list-btn"
                :href="src.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{{ src.name }}</span>
                <span class="muted">{{ src.mediaType }}</span>
              </a>
            </template>
            <p v-else class="muted">Offline text guidance only — no verified external demo yet.</p>
          </div>

          <div v-show="tab === 'edit'" role="tabpanel" class="stack edit-panel">
            <label>
              <span class="label">Rep min</span>
              <input v-model.number="editDraft.repMin" type="number" min="0">
            </label>
            <label>
              <span class="label">Rep max</span>
              <input v-model.number="editDraft.repMax" type="number" min="0">
            </label>
            <label v-if="exercise.weightMode !== 'bodyweight'">
              <span class="label">Current weight kg</span>
              <input v-model.number="editDraft.currentWeightKg" type="number" min="0" step="any">
            </label>
            <label v-if="exercise.weightMode !== 'bodyweight'">
              <span class="label">Weight step kg</span>
              <input v-model.number="editDraft.weightStepKg" type="number" min="0" step="any">
            </label>
            <label v-if="exercise.slotId">
              <span class="label">Weekly sets (rarely change)</span>
              <input v-model.number="editDraft.weeklySets" type="number" min="0">
            </label>
            <label>
              <span class="label">Notes</span>
              <textarea v-model="editDraft.notes" rows="3" />
            </label>
            <button type="button" class="accent" @click="saveEdit">Save</button>
          </div>
        </div>

        <div class="tabs" role="tablist" aria-label="Exercise sections">
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'overview'"
            :class="{ on: tab === 'overview' }"
            @click="tab = 'overview'"
          >
            Overview
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'guide'"
            :class="{ on: tab === 'guide' }"
            @click="tab = 'guide'"
          >
            Guide
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'edit'"
            :class="{ on: tab === 'edit' }"
            @click="tab = 'edit'"
          >
            Edit
          </button>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.exercise-sheet {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px));
}
.sheet-head {
  flex-shrink: 0;
  margin-bottom: 8px;
}
.sheet-title {
  font-size: 22px;
  margin: 4px 0 0;
}
.sheet-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding-bottom: 12px;
}
.overview {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ov-block {
  padding: 10px 0;
  border-bottom: 1px solid var(--rule);
}
.ov-block:last-child {
  border-bottom: 0;
}
.ov-block .section-title {
  margin: 0 0 6px;
}
.ov-value {
  margin: 0;
  color: var(--text);
  font-size: 15px;
  line-height: 1.35;
}

.sheet-fade-enter-active,
.sheet-fade-leave-active {
  transition: opacity 280ms ease;
}
.sheet-fade-enter-from,
.sheet-fade-leave-to {
  opacity: 0;
}

.sheet-up-enter-active {
  transition: transform 380ms cubic-bezier(0.32, 0.72, 0, 1);
}
.sheet-up-leave-active {
  transition: transform 280ms cubic-bezier(0.4, 0, 1, 1);
}
.sheet-up-enter-from,
.sheet-up-leave-to {
  transform: translateX(-50%) translateY(105%);
}
.sheet-up-enter-to,
.sheet-up-leave-from {
  transform: translateX(-50%) translateY(0);
}

@media (prefers-reduced-motion: reduce) {
  .sheet-fade-enter-active,
  .sheet-fade-leave-active,
  .sheet-up-enter-active,
  .sheet-up-leave-active {
    transition-duration: 0.01ms;
  }
}
.tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  flex-shrink: 0;
  margin: 0;
  border: 1px solid var(--rule);
  background: var(--panel);
}
.tabs button {
  min-height: 44px;
  border: 0;
  border-right: 1px solid var(--rule);
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.tabs button:last-child {
  border-right: 0;
}
.tabs button.on {
  background: var(--panel-2);
  color: var(--text);
}
.weight-edit {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}
.weight-edit input {
  text-align: center;
}
.edit-panel {
  margin-top: 4px;
}
.cues {
  margin: 0;
  padding: 0;
  list-style: none;
}
ol.cues {
  counter-reset: cue;
}
.cues li {
  display: grid;
  grid-template-columns: 2ch 1fr;
  column-gap: 10px;
  margin-bottom: 8px;
  align-items: start;
}
ol.cues li {
  counter-increment: cue;
}
ol.cues li::before {
  content: counter(cue) ".";
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
ul.cues li::before {
  content: "·";
  color: var(--muted);
  text-align: center;
}
.safety {
  border-left: 2px solid var(--accent);
  padding-left: 10px;
  margin: 0;
}
</style>

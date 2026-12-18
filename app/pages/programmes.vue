<script setup lang="ts">
import { CATEGORY_COLOR, CATEGORY_LABEL } from '../../shared/categories'
import { programmeShortLabel, programmeWeeklySets } from '../../shared/programmes'
import type { Programme } from '../../shared/types'

const buff = useBuffStore()
const programmeInk = useProgrammeInk()
const selectedId = ref<string | null>(null)
const creating = ref(false)

const draft = ref({
  name: '',
  focus: '',
  description: '',
  exerciseIds: [] as string[],
  cardioMinutes: 60,
  mobilityDays: 5,
  strengthDays: 2,
})

const programmes = computed(() => buff.allProgrammes)
const selected = computed(() =>
  selectedId.value ? buff.resolveProgramme(selectedId.value) : null,
)
const isActiveWeek = computed(() => selected.value?.id === buff.activeProgrammeId)

const selectedExercises = computed(() => {
  if (!selected.value) return []
  return selected.value.exerciseIds
    .map((id) => buff.exerciseMap[id])
    .filter((e): e is NonNullable<typeof e> => !!e)
})

const selectedSlotSummary = computed(() => {
  if (!selected.value) return []
  return buff.slots
    .map((slot) => ({
      slot,
      target: selected.value!.slotTargets[slot.id] ?? 0,
    }))
    .filter((row) => row.target > 0)
})

const libraryExercises = computed(() =>
  buff.exercises.filter((e) => e.enabled).slice().sort((a, b) => a.name.localeCompare(b.name)),
)

function openProgramme(id: string) {
  creating.value = false
  selectedId.value = id
}

function startCreate() {
  selectedId.value = null
  creating.value = true
  draft.value = {
    name: '',
    focus: '',
    description: '',
    exerciseIds: [],
    cardioMinutes: 60,
    mobilityDays: 5,
    strengthDays: 2,
  }
}

function toggleDraftExercise(id: string) {
  const set = new Set(draft.value.exerciseIds)
  if (set.has(id)) set.delete(id)
  else set.add(id)
  draft.value.exerciseIds = [...set]
}

async function saveCreate() {
  if (!draft.value.exerciseIds.length) return
  const prog = await buff.createProgramme({ ...draft.value })
  creating.value = false
  selectedId.value = prog.id
}

async function useThisWeek() {
  if (!selected.value) return
  await buff.setWeekProgramme(selected.value.id)
}

async function removeCustom(prog: Programme) {
  if (!prog.custom) return
  const ok = window.confirm(`Delete ${prog.name}?`)
  if (!ok) return
  await buff.deleteProgramme(prog.id)
  if (selectedId.value === prog.id) selectedId.value = null
}

function backToList() {
  selectedId.value = null
  creating.value = false
}
</script>

<template>
  <div class="programmes-page">
    <template v-if="!selected && !creating">
      <h1 class="page-title">Programmes</h1>

      <div class="stack">
        <button
          v-for="prog in programmes"
          :key="prog.id"
          type="button"
          class="panel prog-card"
          :style="{ '--prog': prog.color, '--prog-ink': programmeInk(prog.color) }"
          @click="openProgramme(prog.id)"
        >
          <div class="row between">
            <div>
              <div class="label">
                {{ programmeShortLabel(prog) }}
                <span v-if="prog.custom" class="custom-tag">Custom</span>
              </div>
              <div class="display prog-name">{{ prog.name }}</div>
              <div class="prog-focus">{{ prog.focus }}</div>
              <div class="prog-meta">
                {{ prog.exerciseIds.length }} exercises · {{ programmeWeeklySets(prog) }} sets/wk
              </div>
            </div>
            <span v-if="prog.id === buff.activeProgrammeId" class="active-pill">This week</span>
          </div>
        </button>
      </div>

      <button type="button" class="accent add-btn" @click="startCreate">
        Add programme
      </button>
    </template>

    <template v-else-if="creating">
      <div class="row between">
        <button type="button" class="ghost back" @click="backToList">‹ Back</button>
      </div>
      <h1 class="page-title">New programme</h1>
      <div class="stack form">
        <label>
          <span class="label">Name</span>
          <input v-model="draft.name" type="text" placeholder="Programme E" maxlength="40">
        </label>
        <label>
          <span class="label">Focus</span>
          <input v-model="draft.focus" type="text" placeholder="e.g. Upper bias" maxlength="40">
        </label>
        <label>
          <span class="label">Description</span>
          <textarea v-model="draft.description" rows="3" placeholder="What this week emphasises" />
        </label>
        <div class="row between meta-row">
          <label class="tiny">
            <span class="label">Cardio min</span>
            <input v-model.number="draft.cardioMinutes" type="number" min="0">
          </label>
          <label class="tiny">
            <span class="label">Mobility days</span>
            <input v-model.number="draft.mobilityDays" type="number" min="0">
          </label>
          <label class="tiny">
            <span class="label">Strength days</span>
            <input v-model.number="draft.strengthDays" type="number" min="0">
          </label>
        </div>

        <div class="section-title">Exercises · {{ draft.exerciseIds.length }}</div>
        <p class="muted" style="margin:0">Pick from your enabled library. Slot targets are filled from these picks.</p>
        <div class="exercise-pick stack">
          <button
            v-for="ex in libraryExercises"
            :key="ex.id"
            type="button"
            class="list-btn pick-row"
            :class="{ on: draft.exerciseIds.includes(ex.id) }"
            @click="toggleDraftExercise(ex.id)"
          >
            <span>{{ ex.name }}</span>
            <DotMatrixIcon
              v-if="draft.exerciseIds.includes(ex.id)"
              name="check"
              active
              :size="16"
            />
          </button>
        </div>

        <button
          type="button"
          class="accent"
          :disabled="!draft.exerciseIds.length"
          @click="saveCreate"
        >
          Save programme
        </button>
      </div>
    </template>

    <template v-else-if="selected">
      <div class="row between">
        <button type="button" class="ghost back" @click="backToList">‹ Back</button>
        <button
          v-if="selected.custom"
          type="button"
          class="ghost danger-text"
          @click="removeCustom(selected)"
        >
          Delete
        </button>
      </div>

      <h1 class="page-title detail-title">
        <span :style="{ color: selected.color }">{{ programmeShortLabel(selected) }}</span>
        {{ selected.name }}
        <span v-if="selected.custom" class="custom-tag">Custom</span>
      </h1>
      <p class="focus-line" :style="{ color: selected.color }">{{ selected.focus }}</p>
      <p class="desc">{{ selected.description }}</p>

      <div class="meta-grid">
        <div>
          <div class="label">Cardio</div>
          <div>{{ selected.cardioMinutes ?? 60 }} min</div>
        </div>
        <div>
          <div class="label">Mobility</div>
          <div>{{ selected.mobilityDays ?? 5 }} days</div>
        </div>
        <div>
          <div class="label">Strength</div>
          <div>{{ selected.strengthDays ?? 2 }} days</div>
        </div>
        <div>
          <div class="label">Exercises</div>
          <div>{{ selected.exerciseIds.length }}</div>
        </div>
      </div>

      <button
        type="button"
        class="accent use-btn"
        :disabled="isActiveWeek"
        @click="useThisWeek"
      >
        {{ isActiveWeek ? 'Active this week' : 'Use this week' }}
      </button>

      <div class="section-title">Weekly slots</div>
      <div class="stack">
        <div
          v-for="row in selectedSlotSummary"
          :key="row.slot.id"
          class="panel cat-rail slot-row"
          :style="{ '--cat': CATEGORY_COLOR[row.slot.category] }"
        >
          <div class="row between">
            <div>
              <div class="label" :style="{ color: CATEGORY_COLOR[row.slot.category] }">
                {{ CATEGORY_LABEL[row.slot.category] }}
              </div>
              <div>{{ row.slot.name }}</div>
            </div>
            <span class="display sets">{{ row.target }}</span>
          </div>
        </div>
      </div>

      <div class="section-title">Exercises</div>
      <div class="stack">
        <div
          v-for="ex in selectedExercises"
          :key="ex.id"
          class="panel"
        >
          {{ ex.name }}
          <div class="muted ex-meta">{{ ex.equipment }}</div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.programmes-page {
  padding-bottom: 100px;
}
.prog-card {
  text-align: left;
  width: 100%;
  border: 0;
  background: var(--prog);
  color: var(--prog-ink, #ffffff);
  padding: 22px 22px;
}
.prog-card .label,
.prog-card .custom-tag,
.prog-focus,
.prog-meta {
  color: color-mix(in srgb, var(--prog-ink, #ffffff) 80%, transparent);
}
.prog-name {
  font-size: 24px;
  line-height: 1.1;
  margin-top: 2px;
}
.prog-meta {
  margin-top: 4px;
  font-size: 12px;
}
.prog-focus {
  font-size: 12px;
  margin-top: 2px;
}
.active-pill {
  flex-shrink: 0;
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--prog-ink, #ffffff);
}
.custom-tag {
  margin-left: 6px;
  font-size: 9px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}
.add-btn {
  width: 100%;
  margin-top: 16px;
}
.back {
  padding: 0;
  min-height: auto;
  border: 0;
}
.detail-title {
  margin-top: 4px;
  margin-bottom: 4px;
}
.focus-line {
  margin: 0 0 8px;
  font-size: 13px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.desc {
  margin: 0 0 14px;
  color: var(--text);
}
.meta-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px 12px;
  margin-bottom: 14px;
}
.use-btn {
  width: 100%;
  margin-bottom: 8px;
}
.sets {
  font-size: 20px;
  color: var(--accent);
}
.slot-row {
  min-height: auto;
}
.ex-meta {
  font-size: 12px;
  margin-top: 2px;
}
.form label {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.meta-row {
  align-items: flex-start;
}
.tiny {
  flex: 1;
  min-width: 0;
}
.tiny input {
  width: 100%;
}
.exercise-pick {
  max-height: 40dvh;
  overflow: auto;
  margin: 8px 0;
}
.pick-row.on {
  border-color: var(--accent);
  color: var(--text);
}
.danger-text {
  color: var(--danger);
  border: 0;
  min-height: auto;
  padding: 0;
}
</style>

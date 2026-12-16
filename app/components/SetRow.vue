<script setup lang="ts">
import type { Exercise } from '../../shared/types'

const props = defineProps<{
  exercise: Exercise
  completed: number
  target: number
  roundIndex: number
}>()

const emit = defineEmits<{
  log: [payload: { reps: number | null; weightKg: number | null; durationSeconds: number | null; warmup: boolean }]
  guide: []
}>()

const reps = ref(props.exercise.repMin ?? 10)
const weight = ref<number | null>(props.exercise.currentWeightKg)
const durationSec = ref(30)
const warmup = ref(false)

watch(
  () => props.exercise.id,
  () => {
    reps.value = props.exercise.repMin ?? 10
    weight.value = props.exercise.currentWeightKg
    durationSec.value = 30
    warmup.value = false
  },
)

const isDuration = computed(() =>
  props.exercise.trackingType === 'duration',
)

function bumpWeight(dir: 1 | -1) {
  const step = props.exercise.weightStepKg || 2
  const base = weight.value ?? 0
  weight.value = Math.max(0, +(base + dir * step).toFixed(2))
}

function bumpReps(dir: 1 | -1) {
  reps.value = Math.max(0, reps.value + dir)
}

function bumpDuration(dir: 1 | -1) {
  durationSec.value = Math.max(0, durationSec.value + dir * 5)
}

function log() {
  emit('log', {
    reps: isDuration.value ? null : reps.value,
    weightKg: props.exercise.weightMode === 'bodyweight' ? null : weight.value,
    durationSeconds: isDuration.value ? durationSec.value : null,
    warmup: warmup.value,
  })
}
</script>

<template>
  <div class="panel set-row">
    <div class="row between">
      <button type="button" class="ghost name-btn" @click="emit('guide')">
        <span class="label">Exercise</span>
        <span>{{ exercise.name }}</span>
      </button>
      <div class="remain">
        <span class="label">Week</span>
        <DotLights
          :completed="completed"
          :target="target"
          :label="`${exercise.name} ${completed} of ${target}`"
        />
      </div>
    </div>

    <div v-if="!isDuration" class="controls">
      <div>
        <div class="label">
          Reps
          <span v-if="exercise.repMin != null" class="muted"> · {{ exercise.repMin }}–{{ exercise.repMax }}</span>
        </div>
        <div class="row">
          <button type="button" aria-label="Decrease reps" @click="bumpReps(-1)">−</button>
          <input v-model.number="reps" type="number" inputmode="numeric" min="0" aria-label="Reps">
          <button type="button" aria-label="Increase reps" @click="bumpReps(1)">+</button>
        </div>
      </div>
      <div v-if="exercise.weightMode !== 'bodyweight'">
        <div class="label">Working weight kg</div>
        <div class="row">
          <button type="button" aria-label="Decrease weight" @click="bumpWeight(-1)">−</button>
          <input v-model.number="weight" type="number" inputmode="decimal" min="0" step="any" aria-label="Weight">
          <button type="button" aria-label="Increase weight" @click="bumpWeight(1)">+</button>
        </div>
      </div>
    </div>
    <div v-else class="controls">
      <div>
        <div class="label">Seconds</div>
        <div class="row">
          <button type="button" aria-label="Decrease duration" @click="bumpDuration(-1)">−</button>
          <input v-model.number="durationSec" type="number" inputmode="numeric" min="0" aria-label="Duration seconds">
          <button type="button" aria-label="Increase duration" @click="bumpDuration(1)">+</button>
        </div>
      </div>
    </div>

    <div class="row between">
      <label class="row warmup">
        <input v-model="warmup" type="checkbox">
        <span class="label">Warm-up</span>
      </label>
      <button type="button" class="accent" @click="log">Log set</button>
    </div>
  </div>
</template>

<style scoped>
.name-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 0;
  border: 0;
  min-height: auto;
  background: transparent;
  text-align: left;
}
.remain {
  text-align: right;
}
.controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 10px 0;
}
.controls input {
  text-align: center;
  width: 100%;
}
.warmup {
  gap: 8px;
}
.warmup input {
  width: 20px;
  min-height: 20px;
}
</style>

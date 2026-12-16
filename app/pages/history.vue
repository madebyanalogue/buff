<script setup lang="ts">
import { formatDisplayDate, toLocalDateKey } from '../../shared/dates'

const buff = useBuffStore()
const guideExercise = ref<string | null>(null)
const selectedSessionId = ref<string | null>(null)
const chartExerciseId = ref('ex-db-curl')

const finished = computed(() =>
  buff.sessions.filter((s) => s.status === 'finished'),
)

const selected = computed(() =>
  finished.value.find((s) => s.id === selectedSessionId.value) ?? null,
)

const selectedLogs = computed(() =>
  selected.value ? buff.sessionSets(selected.value.id) : [],
)

function durationMin(sessionId: string) {
  const s = buff.sessions.find((x) => x.id === sessionId)
  if (!s?.endedAt) return 0
  return Math.max(1, Math.round((new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime()) / 60000))
}

const chartPoints = computed(() => {
  const logs = buff.setLogs
    .filter((l) => l.exerciseId === chartExerciseId.value && !l.deleted && !l.warmup && l.weightKg != null)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .slice(-12)
  return logs.map((l) => ({
    date: l.localDate.slice(5),
    weight: l.weightKg ?? 0,
    reps: l.reps ?? 0,
  }))
})

const maxWeight = computed(() => Math.max(1, ...chartPoints.value.map((p) => p.weight)))

const openGuide = computed(() => {
  if (!guideExercise.value) return { exercise: null, guide: null }
  const exercise = buff.exerciseMap[guideExercise.value] ?? null
  const guide = exercise ? buff.guideMap[exercise.guideId] ?? null : null
  return { exercise, guide }
})

const cardioMobility = computed(() =>
  [...buff.activityLogs]
    .filter((a) => a.type === 'cardio' || a.type === 'mobility')
    .sort((a, b) => b.localDate.localeCompare(a.localDate))
    .slice(0, 20),
)

async function addCardio() {
  const minutes = Number(window.prompt('Cardio minutes', '20'))
  if (!minutes || minutes <= 0) return
  await buff.logActivity({
    type: 'cardio',
    localDate: toLocalDateKey(),
    durationMinutes: minutes,
    intensity: 'moderate',
    exerciseId: 'ex-walk',
    notes: '',
    track: 'standard',
  })
}

async function addMobility() {
  const minutes = Number(window.prompt('Mobility minutes', '8'))
  if (!minutes || minutes <= 0) return
  await buff.logActivity({
    type: 'mobility',
    localDate: toLocalDateKey(),
    durationMinutes: minutes,
    intensity: null,
    exerciseId: null,
    notes: '',
    track: 'standard',
  })
}
</script>

<template>
  <div>
    <h1 class="page-title">History</h1>

    <div class="section-title">Quick log</div>
    <div class="row">
      <button type="button" @click="addCardio">Cardio minutes</button>
      <button type="button" @click="addMobility">Mobility</button>
    </div>

    <div class="section-title">Sessions</div>
    <div class="stack">
      <button
        v-for="s in finished"
        :key="s.id"
        type="button"
        class="list-btn"
        @click="selectedSessionId = s.id"
      >
        <span>
          <span class="label">{{ formatDisplayDate(s.startedAt.slice(0, 10)) }}</span><br>
          {{ buff.sessionSets(s.id).length }} sets · {{ durationMin(s.id) }} min
        </span>
        <span class="muted">View</span>
      </button>
      <p v-if="!finished.length" class="muted">No finished sessions yet.</p>
    </div>

    <div class="section-title">Progression</div>
    <label class="label">Exercise</label>
    <select v-model="chartExerciseId">
      <option v-for="ex in buff.exercises.filter(e => e.slotId)" :key="ex.id" :value="ex.id">{{ ex.name }}</option>
    </select>
    <div class="chart panel" style="margin-top:8px">
      <div
        v-for="(p, i) in chartPoints"
        :key="i"
        class="bar-wrap"
        :title="`${p.date}: ${p.weight}kg × ${p.reps}`"
      >
        <div class="bar" :style="{ height: `${(p.weight / maxWeight) * 100}%` }" />
        <span class="muted">{{ p.date }}</span>
      </div>
      <p v-if="!chartPoints.length" class="muted">Log weighted sets to see progression.</p>
    </div>

    <div class="section-title">Cardio / mobility</div>
    <div class="stack">
      <div v-for="a in cardioMobility" :key="a.id" class="list-btn activity-row">
        <span>{{ a.type }} · {{ formatDisplayDate(a.localDate) }} · {{ a.durationMinutes }}m</span>
        <button
          type="button"
          class="danger"
          aria-label="Delete activity log"
          @click="buff.deleteActivity(a.id)"
        >
          Delete
        </button>
      </div>
      <p v-if="!cardioMobility.length" class="muted">No quick logs yet.</p>
    </div>

    <Teleport to="body">
      <div v-if="selected" class="sheet-backdrop" @click="selectedSessionId = null" />
      <aside v-if="selected" class="sheet" role="dialog" aria-modal="true" aria-label="Session detail">
        <div class="row between">
          <h2 class="page-title" style="font-size:20px;margin:0">Session</h2>
          <button type="button" class="ghost" @click="selectedSessionId = null">Close</button>
        </div>
        <p class="muted">{{ formatDisplayDate(selected.startedAt.slice(0, 10)) }} · {{ durationMin(selected.id) }} min</p>
        <div class="stack">
          <button
            v-for="log in selectedLogs"
            :key="log.id"
            type="button"
            class="list-btn"
            @click="guideExercise = log.exerciseId"
          >
            <span>{{ buff.exerciseMap[log.exerciseId]?.name }}</span>
            <span class="display">
              <template v-if="log.durationSeconds">{{ log.durationSeconds }}s</template>
              <template v-else>{{ log.reps }} × {{ log.weightKg ?? 'Bodyweight' }}</template>
            </span>
          </button>
        </div>
      </aside>
    </Teleport>

    <ExerciseGuideSheet
      :exercise="openGuide.exercise"
      :guide="openGuide.guide"
      @close="guideExercise = null"
    />
  </div>
</template>

<style scoped>
.chart {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  min-height: 120px;
  overflow-x: auto;
}
.bar-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 28px;
  height: 100px;
  justify-content: flex-end;
}
.bar {
  width: 14px;
  background: var(--accent);
  min-height: 4px;
}
.activity-row {
  cursor: default;
  gap: 10px;
}
.activity-row .danger {
  flex-shrink: 0;
  min-width: auto;
  padding: 0 12px;
}
</style>

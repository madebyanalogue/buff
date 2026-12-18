<script setup lang="ts">
import { formatDisplayDate, toLocalDateKey } from '../../shared/dates'
import { isGymSession, sessionStartDateKey } from '../../shared/sessionTime'
import type { ActivityLog, Exercise, Session, SetLog } from '../../shared/types'

const buff = useBuffStore()
const guideExercise = ref<string | null>(null)
const selectedSessionId = ref<string | null>(null)
const chartExerciseId = ref('ex-db-curl')

const finishedGym = computed(() =>
  buff.sessions
    .filter((s) => s.status === 'finished' && isGymSession(s))
    .slice()
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
)

/** First finished gym session id per calendar day (activities attach once). */
const primarySessionIdByDay = computed(() => {
  const map = new Map<string, string>()
  for (const s of finishedGym.value) {
    const day = sessionStartDateKey(s)
    if (!map.has(day)) map.set(day, s.id)
  }
  return map
})

const activitiesByDay = computed(() => {
  const map = new Map<string, ActivityLog[]>()
  for (const a of buff.activityLogs) {
    if (a.type !== 'cardio' && a.type !== 'mobility') continue
    const list = map.get(a.localDate) ?? []
    list.push(a)
    map.set(a.localDate, list)
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.type.localeCompare(b.type))
  }
  return map
})

const sessionCards = computed(() =>
  finishedGym.value.map((session) => {
    const day = sessionStartDateKey(session)
    const isPrimary = primarySessionIdByDay.value.get(day) === session.id
    return {
      session,
      day,
      activities: isPrimary ? (activitiesByDay.value.get(day) ?? []) : [],
    }
  }),
)

const orphanActivities = computed(() => {
  const daysWithSession = new Set(finishedGym.value.map((s) => sessionStartDateKey(s)))
  return [...buff.activityLogs]
    .filter((a) => (a.type === 'cardio' || a.type === 'mobility') && !daysWithSession.has(a.localDate))
    .sort((a, b) => b.localDate.localeCompare(a.localDate))
})

const selected = computed(() =>
  finishedGym.value.find((s) => s.id === selectedSessionId.value) ?? null,
)

const selectedLogs = computed(() =>
  selected.value ? buff.sessionSets(selected.value.id) : [],
)

const selectedDayActivities = computed(() => {
  if (!selected.value) return []
  return activitiesByDay.value.get(sessionStartDateKey(selected.value)) ?? []
})

function durationMin(session: Session) {
  if (!session.endedAt) return 0
  return Math.max(
    1,
    Math.round((new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 60000),
  )
}

function chartExercise(): Exercise | null {
  return buff.exerciseMap[chartExerciseId.value] ?? null
}

/** Bodyweight / no load → accumulate reps; otherwise accumulate kg×reps volume. */
function usesRepProgress(ex: Exercise | null): boolean {
  if (!ex) return false
  return ex.weightMode === 'bodyweight' || ex.trackingType === 'reps_only' || ex.trackingType === 'duration'
}

function setContribution(log: SetLog, ex: Exercise | null): number {
  if (!ex) return 0
  if (usesRepProgress(ex)) {
    if (ex.trackingType === 'duration') return log.durationSeconds ?? 0
    return log.reps ?? 0
  }
  const weight = log.weightKg ?? 0
  const reps = log.reps ?? 0
  return weight * Math.max(1, reps)
}

const chartPoints = computed(() => {
  const ex = chartExercise()
  const logs = buff.setLogs
    .filter((l) => l.exerciseId === chartExerciseId.value && !l.deleted && !l.warmup)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))

  const byDay = new Map<string, number>()
  for (const log of logs) {
    const contrib = setContribution(log, ex)
    if (contrib <= 0) continue
    byDay.set(log.localDate, (byDay.get(log.localDate) ?? 0) + contrib)
  }

  return [...byDay.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([date, value]) => ({
      date: date.slice(5),
      value: Math.round(value * 10) / 10,
    }))
})

const chartUnit = computed(() => {
  const ex = chartExercise()
  if (!ex) return 'kg'
  if (ex.trackingType === 'duration') return 's'
  if (usesRepProgress(ex)) return 'reps'
  return 'kg'
})

const maxChart = computed(() => Math.max(1, ...chartPoints.value.map((p) => p.value)))

const openGuide = computed(() => {
  if (!guideExercise.value) return { exercise: null, guide: null }
  const exercise = buff.exerciseMap[guideExercise.value] ?? null
  const guide = exercise ? buff.guideMap[exercise.guideId] ?? null : null
  return { exercise, guide }
})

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

function activityLabel(a: ActivityLog) {
  const name = a.exerciseId ? buff.exerciseMap[a.exerciseId]?.name : null
  const kind = a.type === 'cardio' ? 'Cardio' : 'Mobility'
  return name ? `${kind} · ${name}` : kind
}
</script>

<template>
  <div class="history-page">
    <h1 class="page-title">History</h1>

    <div class="section-title">Quick log</div>
    <div class="row">
      <button type="button" @click="addCardio">Cardio minutes</button>
      <button type="button" @click="addMobility">Mobility</button>
    </div>

    <div class="section-title">Sessions</div>
    <div class="stack">
      <div
        v-for="card in sessionCards"
        :key="card.session.id"
        class="panel session-card"
      >
        <button
          type="button"
          class="session-main"
          @click="selectedSessionId = card.session.id"
        >
          <span>
            <span class="label">{{ formatDisplayDate(card.day) }}</span>
            <span class="session-summary">
              {{ buff.sessionSets(card.session.id).length }} sets · {{ durationMin(card.session) }} min
            </span>
          </span>
          <span class="muted">View</span>
        </button>
        <div v-if="card.activities.length" class="session-activities">
          <div
            v-for="a in card.activities"
            :key="a.id"
            class="activity-line"
          >
            <span>{{ activityLabel(a) }} · {{ a.durationMinutes }}m</span>
            <button
              type="button"
              class="ghost danger-text"
              aria-label="Delete activity log"
              @click="buff.deleteActivity(a.id)"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      <div
        v-for="a in orphanActivities"
        :key="a.id"
        class="panel session-card orphan"
      >
        <div class="activity-line orphan-line">
          <span>
            <span class="label">{{ formatDisplayDate(a.localDate) }}</span>
            <span class="session-summary">{{ activityLabel(a) }} · {{ a.durationMinutes }}m</span>
          </span>
          <button
            type="button"
            class="ghost danger-text"
            aria-label="Delete activity log"
            @click="buff.deleteActivity(a.id)"
          >
            Delete
          </button>
        </div>
      </div>

      <p v-if="!sessionCards.length && !orphanActivities.length" class="muted">
        No finished sessions yet.
      </p>
    </div>

    <div class="section-title">Progression</div>
    <label class="label">Exercise</label>
    <select v-model="chartExerciseId">
      <option
        v-for="ex in buff.exercises.filter(e => e.slotId)"
        :key="ex.id"
        :value="ex.id"
      >
        {{ ex.name }}
      </option>
    </select>
    <p class="muted chart-hint">
      <template v-if="chartUnit === 'reps'">Accumulated reps per day</template>
      <template v-else-if="chartUnit === 's'">Accumulated seconds per day</template>
      <template v-else>Accumulated volume (kg × reps) per day</template>
    </p>
    <div class="chart panel">
      <div
        v-for="(p, i) in chartPoints"
        :key="i"
        class="bar-wrap"
        :title="`${p.date}: ${p.value} ${chartUnit}`"
      >
        <span class="bar-value">{{ p.value }}</span>
        <div class="bar" :style="{ height: `${(p.value / maxChart) * 72}%` }" />
        <span class="muted">{{ p.date }}</span>
      </div>
      <p v-if="!chartPoints.length" class="muted">
        Log sets to see {{ chartUnit === 'reps' ? 'rep' : 'volume' }} progression.
      </p>
    </div>

    <Teleport to="body">
      <div v-if="selected" class="sheet-backdrop" @click="selectedSessionId = null" />
      <aside v-if="selected" class="sheet" role="dialog" aria-modal="true" aria-label="Session detail">
        <div class="row between">
          <h2 class="page-title" style="font-size:20px;margin:0">Session</h2>
          <button type="button" class="ghost" @click="selectedSessionId = null">Close</button>
        </div>
        <p class="muted">
          {{ formatDisplayDate(sessionStartDateKey(selected)) }} · {{ durationMin(selected) }} min
        </p>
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
              <template v-else-if="log.weightKg == null">{{ log.reps }} reps</template>
              <template v-else>{{ log.reps }} × {{ log.weightKg }} kg</template>
            </span>
          </button>
        </div>
        <template v-if="selectedDayActivities.length">
          <div class="section-title">Cardio / mobility</div>
          <div class="stack">
            <div v-for="a in selectedDayActivities" :key="a.id" class="list-btn activity-row">
              <span>{{ activityLabel(a) }} · {{ a.durationMinutes }}m</span>
            </div>
          </div>
        </template>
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
.history-page {
  padding-bottom: 100px;
}
.session-card {
  padding: 0;
  overflow: hidden;
}
.session-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 12px;
  border: 0;
  background: transparent;
  text-align: left;
  min-height: var(--touch);
  color: inherit;
}
.session-summary {
  display: block;
  margin-top: 2px;
}
.session-activities {
  border-top: 1px solid var(--hairline);
  padding: 4px 4px 6px;
  background: color-mix(in srgb, var(--panel-2) 55%, transparent);
}
.activity-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 8px;
  font-size: 12px;
  color: var(--text);
}
.orphan-line {
  padding: 12px;
}
.danger-text {
  color: var(--danger);
  border: 0;
  min-height: auto;
  padding: 4px 8px;
  flex-shrink: 0;
}
.chart-hint {
  margin: 6px 0 0;
  font-size: 11px;
}
.chart {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  min-height: 140px;
  overflow-x: auto;
  margin-top: 8px;
  padding-top: 8px;
}
.bar-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 32px;
  height: 120px;
  justify-content: flex-end;
}
.bar-value {
  font-size: 9px;
  color: var(--muted);
  line-height: 1;
}
.bar {
  width: 14px;
  background: var(--accent);
  min-height: 4px;
}
.activity-row {
  cursor: default;
}
</style>

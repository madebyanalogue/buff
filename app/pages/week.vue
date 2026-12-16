<script setup lang="ts">
import { CATEGORY_COLOR, CATEGORY_LABEL, groupSlotProgress } from '../../shared/categories'
import { addDays, weekDayKeys, weekStartMonday } from '../../shared/dates'

const buff = useBuffStore()
const guideExercise = ref<string | null>(null)
const currentWeek = weekStartMonday()
const isCurrent = computed(() => buff.selectedWeekStart === currentWeek)
const days = computed(() => weekDayKeys(buff.selectedWeekStart))

const progress = computed(() => buff.weekProgress)
const groupedSlots = computed(() =>
  groupSlotProgress(buff.slots, progress.value?.slots ?? []),
)

function setsOnDay(day: string) {
  return buff.setLogs.filter((l) => !l.deleted && !l.warmup && l.localDate === day).length
}

function activityOnDay(day: string, type: 'cardio' | 'mobility') {
  return buff.activityLogs.filter((a) => a.localDate === day && a.type === type)
}

async function shiftWeek(dir: -1 | 1) {
  const next = addDays(buff.selectedWeekStart, dir * 7)
  await buff.selectWeek(next)
  await buff.reload()
}

async function goCurrent() {
  await buff.selectWeek(currentWeek)
  await buff.reload()
}

function slotExercise(slotId: string) {
  const slot = buff.slots.find((s) => s.id === slotId)
  return slot ? buff.exerciseMap[slot.defaultExerciseId] ?? null : null
}

function repLabel(ex: { repMin: number | null; repMax: number | null; trackingType: string } | null) {
  if (!ex) return '—'
  if (ex.trackingType === 'duration') return 'Timed'
  if (ex.repMin == null && ex.repMax == null) return '—'
  if (ex.repMin != null && ex.repMax != null && ex.repMin !== ex.repMax) return `${ex.repMin}–${ex.repMax} reps`
  return `${ex.repMin ?? ex.repMax} reps`
}

function weightLabel(ex: ReturnType<typeof slotExercise>) {
  if (!ex || ex.weightMode === 'bodyweight') return 'BW'
  if (ex.currentWeightKg == null) return 'Unset'
  return `${ex.currentWeightKg} kg`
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
    <div class="row between">
      <button type="button" class="ghost" aria-label="Previous week" @click="shiftWeek(-1)">‹</button>
      <div style="text-align:center">
        <div class="label">{{ isCurrent ? 'This week' : 'Past week' }}</div>
        <div class="display">{{ buff.weekLabel() }}</div>
      </div>
      <button type="button" class="ghost" aria-label="Next week" :disabled="buff.selectedWeekStart >= currentWeek" @click="shiftWeek(1)">›</button>
    </div>
    <button v-if="!isCurrent" type="button" style="width:100%;margin-top:8px" @click="goCurrent">Back to current week</button>
    <p v-if="!isCurrent" class="muted">Previous weeks are read-only.</p>

    <div class="section-title">Coverage</div>
    <div class="panel stack">
      <div class="row between">
        <span class="label">Strength</span>
        <span class="display accent-text">{{ Math.round(progress?.strengthCoverage ?? 0) }}%</span>
      </div>
      <MatrixProgress :value="progress?.strengthCoverage ?? 0" />
      <div class="row between">
        <span>Cardio</span>
        <span>{{ progress?.cardioMinutes ?? 0 }} / {{ progress?.cardioTarget ?? 0 }} min</span>
      </div>
      <MatrixProgress :value="progress?.cardioMinutes ?? 0" :max="progress?.cardioTarget || 1" />
      <div class="row between">
        <span>Mobility days</span>
        <DotLights :completed="progress?.mobilityDays ?? 0" :target="progress?.mobilityTarget ?? 0" />
      </div>
      <div class="row between">
        <span>Strength days</span>
        <DotLights :completed="progress?.strengthDays ?? 0" :target="progress?.strengthDaysTarget ?? 0" />
      </div>
    </div>

    <div class="section-title">Calendar</div>
    <div class="cal">
      <div v-for="day in days" :key="day" class="cal-day panel">
        <div class="display cal-date">{{ Number(day.slice(8)) }}</div>
        <div class="muted cal-sets">{{ setsOnDay(day) }}</div>
        <div class="muted" style="font-size:10px">
          {{ activityOnDay(day, 'cardio').length ? 'C' : '·' }}
          {{ activityOnDay(day, 'mobility').length ? 'M' : '·' }}
        </div>
      </div>
    </div>

    <div class="section-title">Slots</div>
    <p class="muted" style="margin-top:0">Tap an exercise to edit working weight. Lights = sets done this week.</p>
    <template v-for="group in groupedSlots" :key="group.category">
      <div class="cat-heading" :style="{ '--cat': CATEGORY_COLOR[group.category] }">
        {{ CATEGORY_LABEL[group.category] }}
      </div>
      <div class="stack">
        <div
          v-for="item in group.items"
          :key="item.slot.id"
          class="panel cat-rail"
          :style="{ '--cat': CATEGORY_COLOR[group.category] }"
        >
          <div class="row between">
            <button
              type="button"
              class="ghost"
              style="padding:0;border:0;min-height:auto;background:transparent;text-align:left"
              @click="guideExercise = slotExercise(item.slot.id)?.id ?? null"
            >
              <div class="label">{{ item.slot.name }}</div>
              <div>{{ slotExercise(item.slot.id)?.name ?? '—' }}</div>
            </button>
            <DotLights
              :completed="item.progress.completed"
              :target="item.progress.target"
              :label="`${item.slot.name} ${item.progress.completed} of ${item.progress.target}`"
            />
          </div>
          <div class="meta muted">
            {{ repLabel(slotExercise(item.slot.id)) }}
            · <span class="weight-readout">{{ weightLabel(slotExercise(item.slot.id)) }}</span>
          </div>
          <div v-if="item.progress.excess" class="muted">Excess +{{ item.progress.excess }}</div>
        </div>
      </div>
    </template>

    <ExerciseGuideSheet
      :exercise="openGuide.exercise"
      :guide="openGuide.guide"
      @close="guideExercise = null"
    />
  </div>
</template>

<style scoped>
.cal {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}
.cal-day {
  padding: 8px 4px;
  text-align: center;
}
.cal-date {
  color: var(--text);
  font-size: 18px;
  font-weight: 400;
  line-height: 1.1;
}
.cal-sets {
  font-size: 11px;
  margin-top: 2px;
}
.meta {
  margin-top: 8px;
  font-size: 12px;
}
.weight-readout {
  color: var(--text);
}
</style>

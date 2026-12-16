<script setup lang="ts">
import { CATEGORY_COLOR, CATEGORY_LABEL, groupSlotProgress } from '../../shared/categories'
import { addDays, weekDayKeys, weekStartMonday } from '../../shared/dates'
import { gymInOutLabelOnDay, gymMinutesOnDay } from '../../shared/sessionTime'
import { filterSlotsForProgramme, getProgramme } from '../../shared/programmes'

const buff = useBuffStore()
const guideExercise = ref<string | null>(null)
const showDetails = ref(false)
const currentWeek = weekStartMonday()
const isCurrent = computed(() => buff.selectedWeekStart === currentWeek)
const days = computed(() => weekDayKeys(buff.selectedWeekStart))
const nowMs = ref(Date.now())
let gymTick: ReturnType<typeof setInterval> | null = null

const progress = computed(() => buff.weekProgress)
const activeProgramme = computed(() => getProgramme(buff.activeProgrammeId))
const groupedSlots = computed(() =>
  groupSlotProgress(
    filterSlotsForProgramme(buff.slots, buff.activeProgrammeId),
    progress.value?.slots ?? [],
  ),
)

async function onProgrammeChange(programmeId: string) {
  await buff.setWeekProgramme(programmeId)
}

onMounted(() => {
  gymTick = setInterval(() => {
    nowMs.value = Date.now()
  }, 30_000)
})

onBeforeUnmount(() => {
  if (gymTick) clearInterval(gymTick)
})

function setsOnDay(day: string) {
  return buff.setLogs.filter((l) => !l.deleted && !l.warmup && l.localDate === day).length
}

function activityOnDay(day: string, type: 'cardio' | 'mobility') {
  return buff.activityLogs.filter((a) => a.localDate === day && a.type === type)
}

function gymMinOnDay(day: string) {
  return gymMinutesOnDay(buff.sessions, day, nowMs.value)
}

function gymInOutOnDay(day: string) {
  return gymInOutLabelOnDay(buff.sessions, day, { separator: '\n' })
}

function workedOutOnDay(day: string) {
  return (
    gymMinOnDay(day) > 0
    || setsOnDay(day) > 0
    || activityOnDay(day, 'cardio').length > 0
    || activityOnDay(day, 'mobility').length > 0
  )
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
  if (!ex || ex.weightMode === 'bodyweight') return 'Bodyweight'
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
  <div class="week-page">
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

    <ProgrammePicker
      :model-value="buff.activeProgrammeId"
      :disabled="!isCurrent"
      label="This week’s programme"
      @update:model-value="onProgrammeChange"
    />

    <div class="section-title">Coverage</div>
    <div class="panel stack">
      <div class="row between">
        <span class="label">Strength</span>
        <span class="display accent-text">{{ Math.round(progress?.strengthCoverage ?? 0) }}%</span>
      </div>
      <DotLights
        variant="bar"
        :completed="Math.round((progress?.strengthCoverage ?? 0) / 10)"
        :target="10"
        label="Strength coverage"
      />
      <div class="row between">
        <span class="label">Cardio</span>
        <span class="display accent-text">{{ progress?.cardioMinutes ?? 0 }}/{{ progress?.cardioTarget ?? 60 }}</span>
      </div>
      <DotLights
        variant="bar"
        :completed="Math.min(10, Math.round(((progress?.cardioMinutes ?? 0) / (progress?.cardioTarget || 1)) * 10))"
        :target="10"
        label="Cardio minutes"
      />
      <div class="row between">
        <span class="label">Mobility</span>
        <span class="display accent-text">{{ progress?.mobilityDays ?? 0 }}/{{ progress?.mobilityTarget ?? 5 }}</span>
      </div>
      <DotLights
        variant="bar"
        :completed="progress?.mobilityDays ?? 0"
        :target="progress?.mobilityTarget ?? 5"
        label="Mobility days"
      />
      <div class="row between">
        <span class="label">Strength days</span>
        <span class="display accent-text">{{ progress?.strengthDays ?? 0 }}/{{ progress?.strengthDaysTarget ?? 2 }}</span>
      </div>
      <DotLights
        variant="bar"
        :completed="progress?.strengthDays ?? 0"
        :target="progress?.strengthDaysTarget ?? 2"
        label="Strength days"
      />
    </div>

    <div class="section-title">Calendar</div>
    <div class="cal">
      <div
        v-for="day in days"
        :key="day"
        class="cal-day panel"
      >
        <div class="display cal-date">{{ Number(day.slice(8)) }}</div>
        <DotLights
          class="cal-matrix"
          :completed="workedOutOnDay(day) ? 1 : 0"
          :target="1"
          :label="workedOutOnDay(day) ? `Worked out on ${day}` : `No workout on ${day}`"
        />
        <div class="muted cal-gym">
          <template v-if="gymMinOnDay(day)">{{ gymMinOnDay(day) }}m</template>
          <template v-else>—</template>
        </div>
        <div v-if="gymInOutOnDay(day)" class="muted cal-inout">{{ gymInOutOnDay(day) }}</div>
        <div class="muted cal-tags">
          {{ activityOnDay(day, 'cardio').length ? 'C' : '·' }}
          {{ activityOnDay(day, 'mobility').length ? 'M' : '·' }}
        </div>
      </div>
    </div>

    <div class="section-title">Slots</div>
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
    <div class="programme-heading" :style="{ '--prog': activeProgramme.color }">
      {{ activeProgramme.name }}
      <span class="muted">· {{ activeProgramme.focus }}</span>
    </div>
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
          <div class="row between slot-row">
            <button
              type="button"
              class="ghost"
              style="padding:0;border:0;min-height:auto;background:transparent;text-align:left"
              @click="guideExercise = slotExercise(item.slot.id)?.id ?? null"
            >
              <div v-if="showDetails" class="label">{{ item.slot.name }}</div>
              <div>{{ slotExercise(item.slot.id)?.name ?? '—' }}</div>
            </button>
            <DotLights
              rtl
              :completed="item.progress.completed"
              :target="item.progress.target"
              :label="`${item.slot.name} ${item.progress.completed} of ${item.progress.target}`"
            />
          </div>
          <template v-if="showDetails">
            <div class="meta muted">
              {{ repLabel(slotExercise(item.slot.id)) }}
              · <span class="weight-readout">{{ weightLabel(slotExercise(item.slot.id)) }}</span>
            </div>
            <div v-if="item.progress.excess" class="muted">Excess +{{ item.progress.excess }}</div>
          </template>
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
.week-page {
  padding-bottom: 100px;
}
.cal {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}
.cal-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  text-align: center;
}
.cal-date {
  color: var(--text);
  font-size: 18px;
  font-weight: 300;
  line-height: 1.1;
}
.cal-matrix {
  justify-content: center;
}
.cal-matrix :deep(.lights) {
  justify-content: center;
}
.cal-gym {
  font-size: 11px;
}
.cal-inout {
  font-size: 9px;
  letter-spacing: 0;
  line-height: 1.2;
  white-space: pre-line;
}
.cal-tags {
  font-size: 10px;
}
.programme-heading {
  margin: 8px 0 4px;
  font-family: var(--font-display);
  font-size: 18px;
  letter-spacing: 0.04em;
  color: var(--prog, var(--text));
}
.programme-heading .muted {
  font-family: var(--font-ui);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.details-row {
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}
.slot-row {
  gap: 16px;
}
.meta {
  margin-top: 8px;
  font-size: 12px;
}
.weight-readout {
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

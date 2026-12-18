<script setup lang="ts">
import { CATEGORY_COLOR, CATEGORY_LABEL, groupSlotProgress } from '../../shared/categories'
import {
  addDays,
  formatMonthLabel,
  formatWeekLabel,
  mondayWeeksInMonth,
  mondayWeeksInYear,
  shiftMonth,
  weekDayKeys,
  weekStartMonday,
  yearWeekSections,
} from '../../shared/dates'
import { gymInOutLabelOnDay, gymMinutesOnDay } from '../../shared/sessionTime'
import { filterSlotsForProgramme } from '../../shared/programmes'
import type { WeekPlan } from '../../shared/types'

type ViewMode = 'week' | 'month' | 'year'

const buff = useBuffStore()
const guideExercise = ref<string | null>(null)
const showDetails = computed(() => !!buff.settings?.showDetails)
const viewMode = ref<ViewMode>('week')
const currentWeek = weekStartMonday()
const isCurrent = computed(() => buff.selectedWeekStart === currentWeek)
const days = computed(() => weekDayKeys(buff.selectedWeekStart))
const nowMs = ref(Date.now())
let gymTick: ReturnType<typeof setInterval> | null = null

const today = new Date()
const monthCursor = ref({ year: today.getFullYear(), monthIndex: today.getMonth() })
const yearCursor = ref(today.getFullYear())
const weekPlansMap = ref<Record<string, WeekPlan | null>>({})
const assigningWeek = ref<string | null>(null)
const programmeOpen = ref(false)

const progress = computed(() => buff.weekProgress)
const activeProgramme = computed(() => buff.activeProgramme)
const weekAccent = computed(() => ({
  '--accent': activeProgramme.value.color,
}))
const groupedSlots = computed(() =>
  groupSlotProgress(
    filterSlotsForProgramme(buff.slots, buff.activeProgrammeId, buff.customProgrammes),
    progress.value?.slots ?? [],
  ),
)

const monthWeeks = computed(() =>
  mondayWeeksInMonth(monthCursor.value.year, monthCursor.value.monthIndex),
)

const monthTitle = computed(() =>
  formatMonthLabel(monthCursor.value.year, monthCursor.value.monthIndex),
)

const yearSections = computed(() => yearWeekSections(yearCursor.value))

const programmes = computed(() => buff.allProgrammes)

async function refreshPlansForWeeks(weeks: string[]) {
  weekPlansMap.value = await buff.plansForWeeks(weeks)
}

async function refreshMonthPlans() {
  await refreshPlansForWeeks(monthWeeks.value)
}

async function refreshYearPlans() {
  await refreshPlansForWeeks(mondayWeeksInYear(yearCursor.value))
}

async function shiftMonthView(dir: -1 | 1) {
  monthCursor.value = shiftMonth(monthCursor.value.year, monthCursor.value.monthIndex, dir)
  await refreshMonthPlans()
}

async function shiftYearView(dir: -1 | 1) {
  yearCursor.value += dir
  await refreshYearPlans()
}

async function setViewMode(mode: ViewMode) {
  viewMode.value = mode
  assigningWeek.value = null
  if (mode === 'month') await refreshMonthPlans()
  if (mode === 'year') await refreshYearPlans()
}

function programmeForWeek(weekStart: string) {
  const plan = weekPlansMap.value[weekStart]
  const id = plan?.programmeId ?? plan?.systemId
  return id ? buff.resolveProgramme(id) : null
}

const programmeInk = useProgrammeInk()

function titleCase(name: string) {
  if (!name) return name
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()
}

function canAssign(weekStart: string) {
  return weekStart >= currentWeek
}

function isThisWeek(weekStart: string) {
  return weekStart === currentWeek
}

async function openWeek(weekStart: string) {
  await buff.selectWeek(weekStart)
  await buff.reload()
  viewMode.value = 'week'
  assigningWeek.value = null
}

async function assignProgramme(weekStart: string, programmeId: string) {
  if (!canAssign(weekStart)) return
  await buff.setProgrammeForWeek(weekStart, programmeId)
  weekPlansMap.value = {
    ...weekPlansMap.value,
    [weekStart]: await ensurePlanSnapshot(weekStart),
  }
  assigningWeek.value = null
  if (weekStart === buff.selectedWeekStart) await buff.reload()
}

async function ensurePlanSnapshot(weekStart: string) {
  const map = await buff.plansForWeeks([weekStart])
  return map[weekStart] ?? null
}

function toggleAssign(weekStart: string) {
  if (!canAssign(weekStart)) return
  assigningWeek.value = assigningWeek.value === weekStart ? null : weekStart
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
  if (!slot) return null
  const preferred = buff.activeProgramme.exerciseIds.find(
    (id) => buff.exerciseMap[id]?.slotId === slotId,
  )
  if (preferred) return buff.exerciseMap[preferred] ?? null
  return buff.exerciseMap[slot.defaultExerciseId] ?? null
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

function exerciseEquipmentLabel(ex: ReturnType<typeof slotExercise>) {
  if (!ex) return ''
  const fromGuide = buff.guideMap[ex.guideId]?.equipment?.trim()
  if (fromGuide && fromGuide !== 'As listed') return fromGuide
  return ex.equipment
}

const openGuide = computed(() => {
  if (!guideExercise.value) return { exercise: null, guide: null }
  const exercise = buff.exerciseMap[guideExercise.value] ?? null
  const guide = exercise ? buff.guideMap[exercise.guideId] ?? null : null
  return { exercise, guide }
})
</script>

<template>
  <div class="week-page" :style="weekAccent">
    <div class="view-modes" role="tablist" aria-label="Calendar scope">
      <button
        type="button"
        class="mode-btn"
        role="tab"
        :aria-selected="viewMode === 'week'"
        :class="{ selected: viewMode === 'week' }"
        @click="setViewMode('week')"
      >
        Week
      </button>
      <button
        type="button"
        class="mode-btn"
        role="tab"
        :aria-selected="viewMode === 'month'"
        :class="{ selected: viewMode === 'month' }"
        @click="setViewMode('month')"
      >
        Month
      </button>
      <button
        type="button"
        class="mode-btn"
        role="tab"
        :aria-selected="viewMode === 'year'"
        :class="{ selected: viewMode === 'year' }"
        @click="setViewMode('year')"
      >
        Year
      </button>
    </div>

    <template v-if="viewMode === 'month'">
      <div class="row between">
        <button type="button" class="ghost" aria-label="Previous month" @click="shiftMonthView(-1)">‹</button>
        <div style="text-align:center">
          <div class="display">{{ monthTitle }}</div>
        </div>
        <button type="button" class="ghost" aria-label="Next month" @click="shiftMonthView(1)">›</button>
      </div>

      <div class="stack month-weeks">
        <div
          v-for="weekStart in monthWeeks"
          :key="weekStart"
          class="panel month-week"
          :class="{ current: isThisWeek(weekStart), past: !canAssign(weekStart) }"
          :style="{
            '--prog': programmeForWeek(weekStart)?.color ?? 'var(--rule)',
            '--accent': programmeForWeek(weekStart)?.color ?? 'var(--accent)',
          }"
        >
          <div class="row between month-week-head">
            <button type="button" class="week-open" @click="openWeek(weekStart)">
              <div class="label">
                <template v-if="isThisWeek(weekStart)">This week</template>
                <template v-else-if="!canAssign(weekStart)">Past week</template>
                <template v-else>Upcoming</template>
              </div>
              <div class="week-range">{{ formatWeekLabel(weekStart) }}</div>
            </button>
            <button
              v-if="canAssign(weekStart)"
              type="button"
              class="ghost assign-toggle"
              :aria-expanded="assigningWeek === weekStart"
              @click="toggleAssign(weekStart)"
            >
              {{ assigningWeek === weekStart ? 'Close' : 'Assign' }}
            </button>
          </div>

          <div class="programme-readout">
            <div
              v-if="programmeForWeek(weekStart)"
              class="display programme-name"
              :style="{ color: programmeForWeek(weekStart)!.color }"
            >
              {{ titleCase(programmeForWeek(weekStart)!.name) }}
            </div>
            <div v-else class="muted">No programme yet</div>
            <div v-if="programmeForWeek(weekStart)" class="muted focus">
              {{ programmeForWeek(weekStart)!.focus }}
            </div>
          </div>

          <div v-if="assigningWeek === weekStart" class="programme-chips" role="listbox" aria-label="Choose programme">
            <button
              v-for="prog in programmes"
              :key="prog.id"
              type="button"
              class="programme-chip"
              :class="{ selected: programmeForWeek(weekStart)?.id === prog.id }"
              :style="{ '--prog': prog.color }"
              @click="assignProgramme(weekStart, prog.id)"
            >
              <span class="programme-chip-dot" aria-hidden="true" />
              <span class="programme-chip-label">{{ titleCase(prog.name) }}</span>
            </button>
          </div>
        </div>
      </div>
    </template>

    <template v-else-if="viewMode === 'year'">
      <div class="row between">
        <button type="button" class="ghost" aria-label="Previous year" @click="shiftYearView(-1)">‹</button>
        <div style="text-align:center">
          <div class="display">{{ yearCursor }}</div>
        </div>
        <button type="button" class="ghost" aria-label="Next year" @click="shiftYearView(1)">›</button>
      </div>

      <div class="year-list">
        <template v-for="section in yearSections" :key="section.key">
          <div class="display year-month-title">{{ section.monthLabel }}</div>
          <div class="stack month-weeks">
            <div
              v-for="weekStart in section.weeks"
              :key="weekStart"
              class="panel month-week year-week"
              :class="{
                current: isThisWeek(weekStart),
                past: !canAssign(weekStart),
                assigned: !!programmeForWeek(weekStart),
              }"
              :style="{
                '--prog': programmeForWeek(weekStart)?.color ?? 'transparent',
                '--prog-ink': programmeInk(programmeForWeek(weekStart)?.color),
                '--accent': programmeForWeek(weekStart)?.color ?? 'var(--accent)',
              }"
            >
              <div class="row between month-week-head">
                <button type="button" class="week-open" @click="openWeek(weekStart)">
                  <div class="label">
                    <template v-if="isThisWeek(weekStart)">This week</template>
                    <template v-else-if="!canAssign(weekStart)">Past week</template>
                    <template v-else>Upcoming</template>
                  </div>
                  <div class="week-range">{{ formatWeekLabel(weekStart) }}</div>
                </button>
                <button
                  v-if="canAssign(weekStart)"
                  type="button"
                  class="ghost assign-toggle"
                  :aria-expanded="assigningWeek === weekStart"
                  @click="toggleAssign(weekStart)"
                >
                  {{ assigningWeek === weekStart ? 'Close' : 'Assign' }}
                </button>
              </div>

              <div class="programme-readout">
                <div
                  v-if="programmeForWeek(weekStart)"
                  class="display programme-name"
                >
                  {{ titleCase(programmeForWeek(weekStart)!.name) }}
                </div>
                <div v-else class="muted">No programme yet</div>
                <div v-if="programmeForWeek(weekStart)" class="muted focus">
                  {{ programmeForWeek(weekStart)!.focus }}
                </div>
              </div>

              <div v-if="assigningWeek === weekStart" class="programme-chips" role="listbox" aria-label="Choose programme">
                <button
                  v-for="prog in programmes"
                  :key="prog.id"
                  type="button"
                  class="programme-chip"
                  :class="{ selected: programmeForWeek(weekStart)?.id === prog.id }"
                  :style="{ '--prog': prog.color }"
                  @click="assignProgramme(weekStart, prog.id)"
                >
                  <span class="programme-chip-dot" aria-hidden="true" />
                  <span class="programme-chip-label">{{ titleCase(prog.name) }}</span>
                </button>
              </div>
            </div>
          </div>
        </template>
      </div>
    </template>

    <template v-else>
      <div class="row between week-nav">
        <button type="button" class="ghost week-nav-btn" aria-label="Previous week" @click="shiftWeek(-1)">
          <svg class="pixel-chevron" viewBox="0 0 4 7" width="8" height="14" aria-hidden="true" shape-rendering="crispEdges">
            <rect x="3" y="0" width="1" height="1" />
            <rect x="2" y="1" width="1" height="1" />
            <rect x="1" y="2" width="1" height="1" />
            <rect x="0" y="3" width="1" height="1" />
            <rect x="1" y="4" width="1" height="1" />
            <rect x="2" y="5" width="1" height="1" />
            <rect x="3" y="6" width="1" height="1" />
          </svg>
        </button>
        <div style="text-align:center">
          <div class="label">{{ isCurrent ? 'This week' : 'Past week' }}</div>
          <div class="display">{{ buff.weekLabel() }}</div>
        </div>
        <button type="button" class="ghost week-nav-btn" aria-label="Next week" @click="shiftWeek(1)">
          <svg class="pixel-chevron" viewBox="0 0 4 7" width="8" height="14" aria-hidden="true" shape-rendering="crispEdges">
            <rect x="0" y="0" width="1" height="1" />
            <rect x="1" y="1" width="1" height="1" />
            <rect x="2" y="2" width="1" height="1" />
            <rect x="3" y="3" width="1" height="1" />
            <rect x="2" y="4" width="1" height="1" />
            <rect x="1" y="5" width="1" height="1" />
            <rect x="0" y="6" width="1" height="1" />
          </svg>
        </button>
      </div>
      <button v-if="!isCurrent" type="button" style="width:100%;margin-top:8px" @click="goCurrent">Back to current week</button>
      <p v-if="!isCurrent" class="muted">Previous weeks are read-only.</p>

      <div v-if="canAssign(buff.selectedWeekStart)" class="programme-change">
        <div
          class="programme-chips"
          role="listbox"
          aria-label="Choose programme"
        >
          <button
            v-for="prog in programmes"
            :key="prog.id"
            type="button"
            class="programme-chip"
            :class="{ selected: activeProgramme.id === prog.id }"
            :style="{ '--prog': prog.color }"
            @click="assignProgramme(buff.selectedWeekStart, prog.id)"
          >
            <span class="programme-chip-dot" aria-hidden="true" />
            <span class="programme-chip-label">{{ titleCase(prog.name) }}</span>
          </button>
        </div>
      </div>

      <div
        class="panel programme-disclosure"
        :style="{
          '--prog': activeProgramme.color,
          '--prog-ink': programmeInk(activeProgramme.color),
          '--accent': activeProgramme.color,
        }"
      >
        <button
          type="button"
          class="programme-toggle"
          :aria-expanded="programmeOpen"
          @click="programmeOpen = !programmeOpen"
        >
          <span class="display programme-toggle-title">{{ titleCase(activeProgramme.name) }}</span>
          <span class="programme-chevron" aria-hidden="true">
            <DotMatrixIcon
              :name="programmeOpen ? 'minus' : 'plus'"
              :active="programmeOpen"
              :size="18"
              :animate="false"
            />
          </span>
        </button>
        <div v-if="programmeOpen" class="programme-body">
          <p class="programme-focus">{{ activeProgramme.focus }}</p>
          <p v-if="activeProgramme.description" class="muted programme-desc">
            {{ activeProgramme.description }}
          </p>
        </div>
      </div>

      <div class="section-title">Coverage</div>
      <div class="panel stack coverage-panel">
        <div class="coverage-group">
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
        </div>
        <div class="coverage-group">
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
        </div>
        <div class="coverage-group">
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
        </div>
        <div class="coverage-group">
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
              <div
                v-if="exerciseEquipmentLabel(slotExercise(item.slot.id))"
                class="slot-equipment"
              >
                {{ exerciseEquipmentLabel(slotExercise(item.slot.id)) }}
              </div>
              <div v-if="item.progress.excess" class="muted">Excess +{{ item.progress.excess }}</div>
            </template>
          </div>
        </div>
      </template>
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
.week-nav {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(120% 100% at 50% 0%, rgba(255, 255, 255, 0.07) 0%, transparent 55%),
    linear-gradient(180deg, #161816 0%, #101210 100%);
  border: 2px solid #2c2f2c;
  border-radius: 10px;
  padding: 15px;
  color: #f0f3ec;
  box-shadow:
    inset 0 2px 8px rgba(0, 0, 0, 0.75),
    inset 0 0 0 1px rgba(255, 255, 255, 0.05),
    0 1px 0 rgba(255, 255, 255, 0.08);
}
.week-nav::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: repeating-linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0.025) 0px,
    rgba(255, 255, 255, 0.025) 1px,
    transparent 1px,
    transparent 3px
  );
}
.week-nav .display {
  text-shadow: 0 0 10px rgba(240, 243, 236, 0.25);
}
.week-nav button {
  color: #f0f3ec;
}
.week-nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 10px;
}
.pixel-chevron {
  display: block;
  fill: currentColor;
  filter: drop-shadow(0 0 6px rgba(240, 243, 236, 0.25));
}
.week-nav .label {
  color: rgba(240, 243, 236, 0.6);
}
.programme-disclosure {
  margin: 7px 0 8px;
  border: 0;
  background: var(--prog, var(--accent));
  color: var(--prog-ink, #ffffff);
  padding: 17px 22px;
}
.programme-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  border: 0;
  background: transparent;
  padding: 0;
  min-height: auto;
  text-align: left;
  color: inherit;
}
.programme-toggle-title {
  font-size: 26px;
  letter-spacing: 0;
  line-height: 1;
  color: var(--prog-ink, #ffffff);
}
.programme-chevron {
  display: inline-flex;
  flex-shrink: 0;
  color: var(--prog-ink, #ffffff);
}
.programme-chevron :deep(.dot-matrix),
.programme-chevron :deep(.dot-matrix.active) {
  color: currentColor;
}
.programme-body {
  margin-top: 10px;
}
.programme-change {
  margin: 12px 0 6px;
}
.programme-change .programme-chips {
  margin-top: 0;
}
.programme-focus {
  margin: 0 0 6px;
  font-size: 12px;
  color: var(--prog-ink, #ffffff);
}
.programme-desc {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--prog-ink, #ffffff) 80%, transparent);
}
.programme-disclosure .programme-chip {
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--prog-ink, #ffffff) 14%, transparent);
  color: var(--prog-ink, #ffffff);
}
.programme-disclosure .programme-chip .programme-chip-dot {
  background: var(--prog-ink, #ffffff);
  opacity: 0.6;
}
.programme-disclosure .programme-chip.selected {
  background: var(--prog-ink, #ffffff);
  color: var(--prog, var(--accent));
}
.programme-disclosure .programme-chip.selected .programme-chip-dot {
  background: var(--prog, var(--accent));
  opacity: 1;
}
.programme-disclosure .programme-chip.selected .programme-chip-label {
  color: var(--prog, var(--accent));
}
.programme-disclosure .programme-chip.selected::after {
  display: none;
}
.view-modes {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: var(--panel);
  border: 1px solid var(--rule);
  border-radius: var(--radius-lg);
  margin-bottom: 12px;
}
.mode-btn {
  flex: 1;
  min-width: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.mode-btn.selected {
  background: var(--bg);
  color: var(--text);
  font-weight: 600;
}
.month-weeks {
  gap: 10px;
  margin-top: 12px;
}
.year-list {
  margin-top: 8px;
}
.year-month-title {
  font-size: 28px;
  letter-spacing: 0;
  line-height: 1;
  margin: 20px 0 4px;
  color: var(--text);
}
.year-list > .year-month-title:first-child {
  margin-top: 12px;
}
.month-week {
  border-left: 2px solid var(--prog, var(--accent));
  padding-left: 14px;
}
.year-list .year-week {
  border: 1px solid var(--hairline);
  border-left: 1px solid var(--hairline);
  padding-left: 12px;
  background: var(--panel);
  color: var(--muted);
}
.year-list .year-week.assigned {
  border-color: var(--prog);
  background: var(--prog);
  color: var(--prog-ink, #ffffff);
}
.year-list .year-week.assigned .week-range,
.year-list .year-week.assigned .programme-name,
.year-list .year-week.assigned .assign-toggle {
  color: var(--prog-ink, #ffffff);
}
.year-list .year-week.assigned .label,
.year-list .year-week.assigned .focus {
  color: color-mix(in srgb, var(--prog-ink, #ffffff) 80%, transparent);
}
.year-list .year-week.assigned .assign-toggle {
  border-color: color-mix(in srgb, var(--prog-ink, #ffffff) 35%, transparent);
}
.year-list .year-week:not(.assigned) .programme-name {
  color: var(--muted);
}
.year-list .programme-chip {
  border: 1px solid var(--hairline);
  border-radius: var(--radius-sm);
  background: var(--panel-2);
  color: var(--muted);
}
.year-list .programme-chip .programme-chip-dot {
  background: var(--muted);
}
.year-list .programme-chip.selected {
  border-color: var(--prog);
  background: color-mix(in srgb, var(--prog) 18%, var(--panel));
  color: var(--prog);
}
.year-list .programme-chip.selected .programme-chip-dot {
  background: var(--prog);
}
.year-list .programme-chip.selected::after {
  display: none;
}
.year-list .year-week.assigned .programme-chip {
  border-color: transparent;
  background: color-mix(in srgb, var(--prog-ink, #ffffff) 16%, transparent);
  color: var(--prog-ink, #ffffff);
}
.year-list .year-week.assigned .programme-chip .programme-chip-dot {
  background: var(--prog-ink, #ffffff);
  opacity: 0.65;
}
.year-list .year-week.assigned .programme-chip.selected {
  background: var(--prog-ink, #ffffff);
  color: var(--prog);
}
.year-list .year-week.assigned .programme-chip.selected .programme-chip-dot {
  background: var(--prog);
  opacity: 1;
}
.year-list .year-week.assigned .programme-chip.selected .programme-chip-label {
  color: var(--prog);
}
.month-week.past {
  opacity: 0.72;
}
.month-week-head {
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 6px;
}
.week-open {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  padding: 0;
  min-height: auto;
  text-align: left;
}
.week-range {
  font-size: 13px;
  color: var(--text);
}
.assign-toggle {
  flex-shrink: 0;
  min-height: 36px;
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.programme-readout {
  margin-bottom: 4px;
}
.programme-name {
  font-size: 28px;
  letter-spacing: 0;
  line-height: 1;
  margin-bottom: 4px;
}
.focus {
  font-size: 12px;
}
.programme-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}
.programme-chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: 0 0 auto;
  min-height: 36px;
  padding: 0 12px 0 10px;
  border: 0;
  background: transparent;
  color: var(--muted);
}
.programme-chip.selected {
  color: var(--text);
}
.programme-chip.selected::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 0;
  height: 2px;
  background: var(--prog, var(--accent));
}
.programme-chip-dot {
  width: 7px;
  height: 7px;
  flex-shrink: 0;
  background: var(--prog, var(--muted));
}
.programme-chip-label {
  font-size: 11px;
  letter-spacing: 0.04em;
  white-space: nowrap;
}
.programme-chip.selected .programme-chip-label {
  font-weight: 600;
  color: var(--prog, var(--accent));
}
.coverage-panel {
  padding: 22px 22px 22px 24px;
  gap: 16px;
}
.coverage-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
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
.slot-row {
  gap: 16px;
}
.meta {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dotted color-mix(in srgb, var(--text) 20%, transparent);
  font-size: 12px;
}
.slot-equipment {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dotted color-mix(in srgb, var(--text) 20%, transparent);
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--text);
}
.weight-readout {
  color: var(--text);
}
</style>

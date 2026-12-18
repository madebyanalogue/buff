<script setup lang="ts">
import {
  formatClockFromSeconds,
  formatDigitalClock,
  isGymSession,
  sessionElapsedMs,
  sessionStartDateKey,
} from '../../shared/sessionTime'
import { toLocalDateKey } from '../../shared/dates'
import type { Session } from '../../shared/types'

const buff = useBuffStore()
const today = toLocalDateKey()

const nowMs = ref(Date.now())
const restLeft = ref(0)
const restActive = ref(false)
const clockStyle = ref<'dial' | 'matrix'>('dial')
const isLight = computed(() => buff.settings?.theme === 'light')

function toggleClockStyle() {
  clockStyle.value = clockStyle.value === 'dial' ? 'matrix' : 'dial'
}

let tick: ReturnType<typeof setInterval> | null = null
let raf = 0
let restTimer: ReturnType<typeof setInterval> | null = null

const session = computed(() => buff.activeSession)
const running = computed(() => !!session.value && session.value.status !== 'finished')
const paused = computed(() => session.value?.status === 'paused')
const smoothDial = computed(
  () => isLight.value && clockStyle.value === 'dial' && running.value && !paused.value,
)

const effectiveNow = computed(() => {
  if (session.value?.status === 'paused' && session.value.pausedAt) {
    return new Date(session.value.pausedAt).getTime()
  }
  return nowMs.value
})

const elapsedMs = computed(() => {
  if (!session.value) return 0
  return sessionElapsedMs(session.value, effectiveNow.value)
})

const display = computed(() => {
  if (!session.value) return formatDigitalClock(0)
  return formatDigitalClock(elapsedMs.value)
})

const restDisplay = computed(() => formatClockFromSeconds(restLeft.value))

const restDefaultSeconds = computed(() => buff.settings?.restTimerDefaultSeconds ?? 90)

/** Finished gym sessions started today — cards under the clock. */
const loggedToday = computed(() =>
  buff.sessions
    .filter(
      (s) =>
        s.status === 'finished'
        && isGymSession(s)
        && sessionStartDateKey(s) === today,
    )
    .slice()
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
)

const headLabel = computed(() => {
  if (paused.value) return 'Paused'
  if (running.value) return 'Session'
  return 'Session'
})

/** Gallop only while the work clock is actively ticking. */
const horseRunning = computed(() => running.value && !paused.value)
const horsePaused = computed(() => paused.value)

function loggedDurationLabel(s: Session) {
  const totalMin = Math.max(1, Math.round(sessionElapsedMs(s) / 60000))
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h <= 0) return `${m} min`
  if (m <= 0) return `${h} hr`
  return `${h} hr ${m} min`
}

function loggedTimeLabel(s: Session) {
  return new Date(s.startedAt).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function clearTick() {
  if (tick) {
    clearInterval(tick)
    tick = null
  }
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
}

function stopRest() {
  if (restTimer) {
    clearInterval(restTimer)
    restTimer = null
  }
  restLeft.value = 0
  restActive.value = false
}

function rafLoop() {
  nowMs.value = Date.now()
  raf = requestAnimationFrame(rafLoop)
}

function syncTick() {
  clearTick()
  if (smoothDial.value) {
    rafLoop()
    return
  }
  tick = setInterval(() => {
    nowMs.value = Date.now()
  }, 250)
}

watch(smoothDial, () => syncTick(), { immediate: false })

onMounted(() => {
  syncTick()
})

onBeforeUnmount(() => {
  clearTick()
  stopRest()
})

async function start() {
  if (session.value?.status === 'paused') await buff.resumeSession()
  else if (!session.value) await buff.startSession()
  nowMs.value = Date.now()
}

async function pause() {
  if (!running.value || paused.value) return
  await buff.pauseSession()
  nowMs.value = Date.now()
}

async function resume() {
  await buff.resumeSession()
  nowMs.value = Date.now()
}

async function clearSession() {
  if (!paused.value) return
  stopRest()
  await buff.discardSession()
  nowMs.value = Date.now()
}

/** Log current elapsed time as a finished session card (does not navigate). */
async function logSession() {
  if (!running.value) return
  stopRest()
  await buff.finishSession()
  nowMs.value = Date.now()
}

async function deleteLogged(id: string) {
  const s = loggedToday.value.find((x) => x.id === id)
  const label = s ? loggedDurationLabel(s) : 'this session'
  const ok = window.confirm(`Delete logged time (${label})? This cannot be undone.`)
  if (!ok) return
  await buff.deleteSession(id)
}

function startRest() {
  const secs = restDefaultSeconds.value
  if (secs <= 0) return
  stopRest()
  restActive.value = true
  restLeft.value = secs
  restTimer = setInterval(() => {
    restLeft.value -= 1
    if (restLeft.value <= 0) stopRest()
  }, 1000)
}
</script>

<template>
  <div class="timer-block">
    <div
      class="session-timer panel"
      :class="{ running, paused }"
    >
      <div class="row between timer-head">
        <span class="label">{{ headLabel }}</span>
        <button
          v-if="isLight"
          type="button"
          class="ghost clock-style-toggle"
          :aria-pressed="clockStyle === 'dial'"
          @click="toggleClockStyle"
        >
          {{ clockStyle === 'dial' ? 'matrix' : 'dial' }}
        </button>
      </div>

      <div class="clock-stage">
        <div v-if="false" class="horse-slot" aria-hidden="true">
          <DotMatrixHorse
            :running="horseRunning"
            :paused="horsePaused"
            :dot-size="2.8"
            :dot-gap="2.2"
            :fps="12"
          />
        </div>
        <div class="clock" aria-live="polite">
          <DotMatrixClock
            :value="display"
            :elapsed-ms="elapsedMs"
            :pitch="5"
            :radius="1.4"
            :style-mode="isLight ? clockStyle : 'matrix'"
          />
        </div>
      </div>

      <div class="row actions">
        <template v-if="!running">
          <button type="button" class="accent start" @click="start">
            Start session
          </button>
        </template>
        <template v-else-if="paused">
          <button type="button" class="accent" @click="resume">
            Resume
          </button>
          <button type="button" class="ghost clear" @click="clearSession">
            Clear
          </button>
          <button type="button" class="ghost log" @click="logSession">
            Log
          </button>
        </template>
        <template v-else>
          <button type="button" class="pause" @click="pause">
            Pause
          </button>
          <button type="button" class="ghost log" @click="logSession">
            Log
          </button>
        </template>
      </div>
    </div>

    <div
      v-if="running"
      class="rest-panel panel"
      :class="{ active: restActive }"
    >
      <div class="row between timer-head">
        <span class="label">Rest</span>
        <span v-if="!restActive" class="muted rest-default">{{ restDefaultSeconds }}s</span>
      </div>

      <template v-if="restActive">
        <div class="rest-clock" aria-live="polite">
          <DotMatrixClock :value="restDisplay" :pitch="5" :radius="1.4" />
        </div>
        <div class="row actions">
          <button type="button" class="accent" @click="stopRest">
            Skip
          </button>
        </div>
      </template>
      <template v-else>
        <div class="row actions">
          <button
            type="button"
            class="rest-start"
            :disabled="restDefaultSeconds <= 0"
            @click="startRest"
          >
            Start rest
          </button>
        </div>
      </template>
    </div>

    <div v-if="loggedToday.length" class="logged-stack stack">
      <div
        v-for="s in loggedToday"
        :key="s.id"
        class="panel logged-card"
      >
        <div class="logged-main">
          <span class="label">Logged</span>
          <span class="logged-time display">{{ loggedDurationLabel(s) }}</span>
          <span class="muted logged-when">{{ loggedTimeLabel(s) }}</span>
        </div>
        <button
          type="button"
          class="ghost danger logged-delete"
          aria-label="Delete logged session"
          @click="deleteLogged(s.id)"
        >
          Delete
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.timer-block {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.session-timer,
.rest-panel {
  padding: 14px 12px 12px;
}
.timer-head {
  margin-bottom: 6px;
}
.clock-style-toggle {
  min-height: auto;
  min-width: auto;
  padding: 0;
  border: 0;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}
.clock-style-toggle[aria-pressed='true'] {
  color: var(--text);
}
.clock-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px 0 10px;
}
.horse-slot {
  height: 115px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  pointer-events: none;
  margin-top: 10px;
}
.clock {
  color: var(--accent);
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}
.session-timer:not(.running) .clock,
.session-timer.paused .clock {
  color: var(--muted);
}
.rest-panel {
  border-color: color-mix(in srgb, var(--accent) 35%, var(--rule));
}
.rest-panel.active {
  border-color: color-mix(in srgb, var(--accent) 60%, var(--rule));
  background: color-mix(in srgb, var(--accent) 12%, var(--panel));
}
.rest-panel .label {
  color: var(--accent);
}
.rest-default {
  font-size: 12px;
}
.rest-clock {
  color: var(--rest);
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 4px 0 6px;
}
.pause,
.rest-start {
  background: #fff;
  color: var(--text);
  border-color: transparent;
}
.rest-start {
  color: var(--rest);
  width: 100%;
}
.rest-start:disabled {
  opacity: 0.35;
}
:global(html[data-theme='dark']) .pause,
:global(html[data-theme='dark']) .rest-start {
  background: var(--panel-2);
}
.actions {
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 8px;
}
.actions button {
  flex: 1;
  min-width: 0;
}
.actions .start {
  width: 100%;
  flex: 1 1 100%;
}
.log {
  background: var(--panel-2);
}
.logged-stack {
  gap: 8px;
}
.logged-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px;
}
.logged-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.logged-time {
  font-size: 18px;
  color: var(--text);
}
.logged-when {
  font-size: 12px;
}
.logged-delete {
  flex-shrink: 0;
  min-width: unset;
  padding-inline: 12px;
}
</style>

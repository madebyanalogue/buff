<script setup lang="ts">
import {
  formatClockFromSeconds,
  formatDigitalClock,
  gymInOutLabelOnDay,
  gymMinutesOnDay,
  sessionElapsedMs,
} from '../../shared/sessionTime'
import { toLocalDateKey } from '../../shared/dates'

const buff = useBuffStore()
const today = toLocalDateKey()

const mode = ref<'work' | 'rest'>('work')
const restLeft = ref(0)
const nowMs = ref(Date.now())

let tick: ReturnType<typeof setInterval> | null = null
let restTimer: ReturnType<typeof setInterval> | null = null

const session = computed(() => buff.activeSession)
const running = computed(() => !!session.value && session.value.status !== 'finished')
const paused = computed(() => session.value?.status === 'paused')

const effectiveNow = computed(() => {
  if (session.value?.status === 'paused' && session.value.pausedAt) {
    return new Date(session.value.pausedAt).getTime()
  }
  return nowMs.value
})

const workDisplay = computed(() => {
  if (!session.value) return formatDigitalClock(0)
  return formatDigitalClock(sessionElapsedMs(session.value, effectiveNow.value))
})

const restDisplay = computed(() => formatClockFromSeconds(restLeft.value))

const display = computed(() => (mode.value === 'rest' ? restDisplay.value : workDisplay.value))

const todayGymMin = computed(() => gymMinutesOnDay(buff.sessions, today, nowMs.value))

const inOutLabel = computed(() => gymInOutLabelOnDay(buff.sessions, today))

const headLabel = computed(() => {
  if (mode.value === 'rest') return 'Rest'
  if (paused.value) return 'Paused'
  return 'Session'
})

function clearTick() {
  if (tick) {
    clearInterval(tick)
    tick = null
  }
}

function clearRest() {
  if (restTimer) {
    clearInterval(restTimer)
    restTimer = null
  }
  restLeft.value = 0
  mode.value = 'work'
}

function ensureTick() {
  if (tick) return
  tick = setInterval(() => {
    nowMs.value = Date.now()
  }, 250)
}

onMounted(() => {
  ensureTick()
})

onBeforeUnmount(() => {
  clearTick()
  if (restTimer) clearInterval(restTimer)
})

watch(
  session,
  (s) => {
    if (!s) clearRest()
  },
)

async function start() {
  clearRest()
  if (session.value?.status === 'paused') await buff.resumeSession()
  else if (!session.value) await buff.startSession()
  mode.value = 'work'
  nowMs.value = Date.now()
}

async function pause() {
  if (!running.value || paused.value) return
  clearRest()
  await buff.pauseSession()
  nowMs.value = Date.now()
}

async function resume() {
  clearRest()
  await buff.resumeSession()
  nowMs.value = Date.now()
}

function startRest() {
  if (!running.value || paused.value) return
  const secs = buff.settings?.restTimerDefaultSeconds ?? 90
  if (secs <= 0) return
  clearRest()
  mode.value = 'rest'
  restLeft.value = secs
  restTimer = setInterval(() => {
    restLeft.value -= 1
    if (restLeft.value <= 0) {
      clearRest()
    }
  }, 1000)
}

function continueWork() {
  clearRest()
}
</script>

<template>
  <div
    class="session-timer panel"
    :class="{ rest: mode === 'rest', running, paused }"
  >
    <div class="row between timer-head">
      <span class="label">{{ headLabel }}</span>
      <span v-if="todayGymMin" class="label gym-total">{{ todayGymMin }} min today</span>
    </div>

    <div class="clock" aria-live="polite">
      <DotMatrixClock :value="display" :pitch="5" :radius="1.4" />
    </div>

    <div v-if="inOutLabel" class="inout muted">
      In / out · {{ inOutLabel }}
    </div>

    <div class="row actions">
      <template v-if="!running">
        <button type="button" class="accent start" @click="start">
          Start session
        </button>
      </template>
      <template v-else-if="mode === 'rest'">
        <button type="button" class="accent" @click="continueWork">
          Continue
        </button>
        <button type="button" class="ghost log" @click="navigateTo('/session')">
          Log
        </button>
      </template>
      <template v-else-if="paused">
        <button type="button" class="accent" @click="resume">
          Resume
        </button>
        <button type="button" class="ghost log" @click="navigateTo('/session')">
          Log
        </button>
      </template>
      <template v-else>
        <button type="button" @click="pause">
          Pause
        </button>
        <button
          type="button"
          class="rest-btn"
          :disabled="buff.settings?.restTimerDefaultSeconds === 0"
          @click="startRest"
        >
          Rest
        </button>
        <button type="button" class="ghost log" @click="navigateTo('/session')">
          Log
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.session-timer {
  margin-top: 4px;
  padding: 14px 12px 12px;
}
.session-timer.rest {
  border-color: var(--rest);
  background: color-mix(in srgb, var(--rest) 10%, var(--panel));
}
.timer-head {
  margin-bottom: 6px;
}
.session-timer.rest .timer-head .label {
  color: var(--rest);
}
.gym-total {
  color: var(--muted);
}
.clock {
  color: var(--accent);
  padding: 10px 0 6px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.session-timer.rest .clock {
  color: var(--rest);
}
.session-timer:not(.running) .clock,
.session-timer.paused .clock {
  color: var(--muted);
}
.inout {
  text-align: center;
  font-size: 11px;
  letter-spacing: 0.04em;
  margin-bottom: 10px;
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
.rest-btn {
  border-color: var(--rest);
  color: var(--rest);
  background: transparent;
}
.rest-btn:disabled {
  opacity: 0.35;
}
.log {
  background: var(--panel-2);
}
</style>

<script setup lang="ts">
/**
 * Solid concentric dial from elapsed ms (smooth).
 * Rings: minutes, seconds, fast (10s lap). 2px gaps.
 * Completed hours: 12×12 markers stacked bottom-right.
 */
const props = withDefaults(defineProps<{
  elapsedMs: number
  size?: number
}>(), {
  size: 148,
})

const GAP = 2
const HOUR_MS = 60 * 60 * 1000
const MARK = 12
const FILL = 'var(--accent)'
const TRACK = 'var(--panel-2)'

const cx = computed(() => props.size / 2)
const cy = computed(() => props.size / 2)

const rings = computed(() => {
  const outer = props.size / 2 - 1
  const thickness = (outer - 2 * GAP) / 3
  const fast = { rOuter: outer, rInner: outer - thickness }
  const seconds = {
    rOuter: fast.rInner - GAP,
    rInner: fast.rInner - GAP - thickness,
  }
  const minutes = {
    rOuter: seconds.rInner - GAP,
    rInner: seconds.rInner - GAP - thickness,
  }
  return { minutes, seconds, fast }
})

const ms = computed(() => Math.max(0, props.elapsedMs))
const hoursComplete = computed(() => Math.floor(ms.value / HOUR_MS))

/** Smooth within the current hour. */
const minutesFrac = computed(() => (ms.value % 3_600_000) / 3_600_000)
/** Smooth within the current minute; invert fill each rotation. */
const secondsLap = computed(() => Math.floor(ms.value / 60_000))
const secondsFrac = computed(() => (ms.value % 60_000) / 60_000)
const secondsInverted = computed(() => secondsLap.value % 2 === 1)
/** Outer ring — full lap every 10s; invert fill each rotation. */
const fastLap = computed(() => Math.floor(ms.value / 10_000))
const fastFrac = computed(() => (ms.value % 10_000) / 10_000)
const fastInverted = computed(() => fastLap.value % 2 === 1)

function polar(r: number, angle: number): [number, number] {
  return [
    cx.value + r * Math.cos(angle),
    cy.value + r * Math.sin(angle),
  ]
}

function trackPath(rInner: number, rOuter: number): string {
  return [
    `M${cx.value} ${cy.value - rOuter}`,
    `A${rOuter} ${rOuter} 0 1 1 ${cx.value - 0.001} ${cy.value - rOuter}`,
    `L${cx.value - 0.001} ${cy.value - rInner}`,
    `A${rInner} ${rInner} 0 1 0 ${cx.value} ${cy.value - rInner}`,
    'Z',
  ].join(' ')
}

function fillPath(rInner: number, rOuter: number, frac: number): string {
  if (frac <= 0.0001) return ''
  if (frac >= 0.9999) return trackPath(rInner, rOuter)

  const a0 = -Math.PI / 2
  const a1 = a0 + frac * Math.PI * 2
  const large = a1 - a0 > Math.PI ? 1 : 0

  const [x0, y0] = polar(rOuter, a0)
  const [x1, y1] = polar(rOuter, a1)
  const [x2, y2] = polar(rInner, a1)
  const [x3, y3] = polar(rInner, a0)

  return [
    `M${x0.toFixed(3)} ${y0.toFixed(3)}`,
    `A${rOuter.toFixed(3)} ${rOuter.toFixed(3)} 0 ${large} 1 ${x1.toFixed(3)} ${y1.toFixed(3)}`,
    `L${x2.toFixed(3)} ${y2.toFixed(3)}`,
    `A${rInner.toFixed(3)} ${rInner.toFixed(3)} 0 ${large} 0 ${x3.toFixed(3)} ${y3.toFixed(3)}`,
    'Z',
  ].join(' ')
}

const tracks = computed(() => ({
  minutes: trackPath(rings.value.minutes.rInner, rings.value.minutes.rOuter),
  seconds: trackPath(rings.value.seconds.rInner, rings.value.seconds.rOuter),
  fast: trackPath(rings.value.fast.rInner, rings.value.fast.rOuter),
}))

const fills = computed(() => ({
  minutes: fillPath(rings.value.minutes.rInner, rings.value.minutes.rOuter, minutesFrac.value),
  seconds: fillPath(rings.value.seconds.rInner, rings.value.seconds.rOuter, secondsFrac.value),
  fast: fillPath(rings.value.fast.rInner, rings.value.fast.rOuter, fastFrac.value),
}))
</script>

<template>
  <div class="ring-clock" role="timer">
    <div class="dial-wrap">
      <svg
        class="dial"
        :width="size"
        :height="size"
        :viewBox="`0 0 ${size} ${size}`"
        aria-hidden="true"
      >
        <g class="ring minutes">
          <path class="track" :d="tracks.minutes" :style="{ fill: TRACK }" />
          <path
            v-if="fills.minutes"
            class="fill"
            :d="fills.minutes"
            :style="{ fill: FILL }"
          />
        </g>
        <g class="ring seconds">
          <path
            class="track"
            :d="tracks.seconds"
            :style="{ fill: secondsInverted ? FILL : TRACK }"
          />
          <path
            v-if="fills.seconds"
            class="fill"
            :d="fills.seconds"
            :style="{ fill: secondsInverted ? TRACK : FILL }"
          />
        </g>
        <g class="ring fast">
          <path
            class="track"
            :d="tracks.fast"
            :style="{ fill: fastInverted ? FILL : TRACK }"
          />
          <path
            v-if="fills.fast"
            class="fill"
            :d="fills.fast"
            :style="{ fill: fastInverted ? TRACK : FILL }"
          />
        </g>
      </svg>
      <div
        v-if="hoursComplete > 0"
        class="hour-marks"
        :aria-label="`${hoursComplete} hour${hoursComplete === 1 ? '' : 's'} complete`"
      >
        <span
          v-for="n in hoursComplete"
          :key="n"
          class="hour-mark"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.ring-clock {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}
.dial-wrap {
  position: relative;
  width: v-bind(size + 'px');
  height: v-bind(size + 'px');
}
.dial {
  display: block;
}
.hour-marks {
  position: absolute;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column-reverse;
  gap: 4px;
  pointer-events: none;
}
.hour-mark {
  width: v-bind(MARK + 'px');
  height: v-bind(MARK + 'px');
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}
</style>

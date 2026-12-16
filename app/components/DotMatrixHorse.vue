<script setup lang="ts">
/**
 * Dot-matrix galloping horse — stepped frames from shared/horseFrames.ts.
 * SVG circles only; no interpolation. Playback driven by parent timer props.
 */
import {
  HORSE_COLS,
  HORSE_FPS,
  HORSE_ROWS,
  horseFrames,
} from '../../shared/horseFrames'

const props = withDefaults(defineProps<{
  /** Session clock actively ticking — continuous loop. */
  running?: boolean
  /** Freeze on the current frame; resume continues from here. */
  paused?: boolean
  /** Playback rate. */
  fps?: number
  /** Dot diameter in px. */
  dotSize?: number
  /** Gap between adjacent dot edges in px. */
  dotGap?: number
  /** Active-dot fill (defaults to app accent via CSS). */
  color?: string
  /** Inactive-dot fill (default transparent). */
  inactiveColor?: string
  /** Overall SVG opacity 0–1. */
  opacity?: number
}>(), {
  running: false,
  paused: false,
  fps: HORSE_FPS,
  /** Match DotMatrixClock pitch 5 / radius 1.4 → diameter 2.8, gap 2.2 */
  dotSize: 2.8,
  dotGap: 2.2,
  color: undefined,
  inactiveColor: 'transparent',
  opacity: 1,
})

const COLS = HORSE_COLS
const ROWS = HORSE_ROWS

/** Pre-parse string rows → flat 0/1 arrays (once). */
const FRAMES: number[][] = horseFrames.map((rows) => {
  const out: number[] = []
  for (const row of rows) {
    for (const ch of row) out.push(ch === '1' ? 1 : 0)
  }
  return out
})

const pitch = computed(() => props.dotSize + props.dotGap)
const radius = computed(() => props.dotSize / 2)
const width = computed(() => COLS * pitch.value)
const height = computed(() => ROWS * pitch.value)

const frameIndex = ref(0)
let timer: ReturnType<typeof setInterval> | null = null
const reduceMotion = ref(false)
let motionMq: MediaQueryList | null = null

const animating = computed(
  () => props.running && !props.paused && !reduceMotion.value,
)

const cells = computed(() => FRAMES[frameIndex.value] ?? FRAMES[0]!)

const svgStyle = computed(() => {
  const style: Record<string, string> = {
    opacity: String(props.opacity),
  }
  if (props.color) style['--horse-on'] = props.color
  style['--horse-off'] = props.inactiveColor
  return style
})

function clearAnim() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function syncAnimation() {
  clearAnim()
  if (reduceMotion.value) {
    frameIndex.value = 0
    return
  }
  if (!props.running && !props.paused) {
    frameIndex.value = 0
    return
  }
  // paused: keep frameIndex, no timer
  if (!animating.value) return
  const ms = Math.max(16, Math.round(1000 / Math.max(1, props.fps)))
  timer = setInterval(() => {
    frameIndex.value = (frameIndex.value + 1) % FRAMES.length
  }, ms)
}

watch(
  () => [props.running, props.paused, props.fps, reduceMotion.value] as const,
  () => syncAnimation(),
  { immediate: true },
)

function onMotionChange() {
  reduceMotion.value = !!motionMq?.matches
}

onMounted(() => {
  motionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
  onMotionChange()
  motionMq.addEventListener('change', onMotionChange)
})

onBeforeUnmount(() => {
  clearAnim()
  motionMq?.removeEventListener('change', onMotionChange)
  motionMq = null
})
</script>

<template>
  <svg
    class="horse"
    :class="{ running: animating, paused, idle: !running && !paused }"
    :width="width"
    :height="height"
    :viewBox="`0 0 ${width} ${height}`"
    :style="svgStyle"
    role="img"
    aria-label="Running horse"
    aria-hidden="true"
  >
    <circle
      v-for="(on, i) in cells"
      :key="i"
      :cx="(i % COLS) * pitch + pitch / 2"
      :cy="Math.floor(i / COLS) * pitch + pitch / 2"
      :r="radius"
      :class="{ on: !!on }"
    />
  </svg>
</template>

<style scoped>
.horse {
  display: block;
  flex-shrink: 0;
  max-width: 100%;
  --horse-on: var(--accent);
  --horse-off: transparent;
}
.horse circle {
  fill: var(--horse-off);
}
.horse circle.on {
  fill: var(--horse-on);
}
</style>

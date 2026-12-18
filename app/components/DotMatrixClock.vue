<script setup lang="ts">
const props = withDefaults(defineProps<{
  /** Clock string like `12:34` or `1:02:03` — normalized to fixed HH:MM:SS slots. */
  value: string
  /** Elapsed ms for smooth dial rings (preferred when styleMode is dial). */
  elapsedMs?: number
  pitch?: number
  radius?: number
  /** `dial` = concentric rings; `matrix` = dot-matrix digits. */
  styleMode?: 'dial' | 'matrix'
}>(), {
  elapsedMs: 0,
  pitch: 4,
  radius: 1.15,
  styleMode: 'matrix',
})

const buff = useBuffStore()
const isLight = computed(() => buff.settings?.theme === 'light')
const showDial = computed(() => props.styleMode === 'dial')

const parts = computed(() => {
  const raw = props.value.trim()
  const nums = raw.split(':').map((p) => Number.parseInt(p, 10) || 0)
  let h = 0
  let m = 0
  let s = 0
  if (nums.length >= 3) {
    h = nums[0] ?? 0
    m = nums[1] ?? 0
    s = nums[2] ?? 0
  } else if (nums.length === 2) {
    m = nums[0] ?? 0
    s = nums[1] ?? 0
  } else if (nums.length === 1) {
    s = nums[0] ?? 0
  }
  return {
    h: Math.min(99, Math.max(0, h)),
    m: Math.min(59, Math.max(0, m)),
    s: Math.min(59, Math.max(0, s)),
  }
})

const pad = (n: number) => (n < 10 ? `0${n}` : String(n))

const glyphs = computed(() => {
  const { h, m, s } = parts.value
  return `${pad(h)}:${pad(m)}:${pad(s)}`.split('')
})

const label = computed(() => glyphs.value.join(''))
</script>

<template>
  <div
    v-if="showDial"
    class="grid-clock"
    role="timer"
    :aria-label="label"
  >
    <DotRingClock :elapsed-ms="elapsedMs" />
  </div>
  <div
    v-else
    class="matrix-clock"
    :class="{ light: isLight }"
    role="timer"
    :aria-label="label"
  >
    <DotMatrixDigit
      v-for="(g, i) in glyphs"
      :key="i"
      :value="g"
      :pitch="pitch"
      :radius="radius"
    />
  </div>
</template>

<style scoped>
.matrix-clock {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  width: 100%;
  line-height: 0;
  color: #fff;
}
.matrix-clock.light {
  color: #2a2a2a;
}
.matrix-clock :deep(.matrix-digit.colon) {
  margin: 0 -1px;
}

.grid-clock {
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 4px 0;
}
</style>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  /** Clock string like `12:34` or `1:02:03` — normalized to fixed HH:MM:SS slots. */
  value: string
  pitch?: number
  radius?: number
}>(), {
  pitch: 4,
  radius: 1.15,
})

/** Always eight fixed glyphs so the timer never changes width. */
const glyphs = computed(() => {
  const raw = props.value.trim()
  const parts = raw.split(':').map((p) => Number.parseInt(p, 10) || 0)
  let h = 0
  let m = 0
  let s = 0
  if (parts.length >= 3) {
    h = parts[0] ?? 0
    m = parts[1] ?? 0
    s = parts[2] ?? 0
  } else if (parts.length === 2) {
    m = parts[0] ?? 0
    s = parts[1] ?? 0
  } else if (parts.length === 1) {
    s = parts[0] ?? 0
  }
  const pad = (n: number) => (n < 10 ? `0${n}` : String(Math.min(99, Math.floor(n))))
  return `${pad(h)}:${pad(m)}:${pad(s)}`.split('')
})
</script>

<template>
  <div class="matrix-clock" role="timer" :aria-label="glyphs.join('')">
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
}
.matrix-clock :deep(.matrix-digit.colon) {
  margin: 0 -1px;
}
</style>

<script setup lang="ts">
/**
 * Fixed 60-dot field (10×6). Fills bottom-left → right, then up.
 */
const props = withDefaults(defineProps<{
  /** How many dots are lit (0–60). */
  filled: number
  label?: string
  pitch?: number
  radius?: number
}>(), {
  label: '',
  pitch: 5,
  radius: 1.5,
})

const COLS = 10
const ROWS = 6
const TOTAL = COLS * ROWS

const lit = computed(() => Math.max(0, Math.min(TOTAL, Math.floor(props.filled))))

const width = computed(() => COLS * props.pitch)
const height = computed(() => ROWS * props.pitch)

/** Fill index 0 = bottom-left; increases rightward, then upward. */
const cells = computed(() => {
  const list: { key: string; cx: number; cy: number; on: boolean }[] = []
  for (let i = 0; i < TOTAL; i++) {
    const col = i % COLS
    const rowFromBottom = Math.floor(i / COLS)
    const row = (ROWS - 1) - rowFromBottom
    list.push({
      key: `${col}-${row}`,
      cx: col * props.pitch + props.pitch / 2,
      cy: row * props.pitch + props.pitch / 2,
      on: i < lit.value,
    })
  }
  return list
})
</script>

<template>
  <div
    class="dot-field"
    role="meter"
    :aria-label="label"
    :aria-valuenow="lit"
    :aria-valuemin="0"
    :aria-valuemax="TOTAL"
  >
    <svg
      class="grid"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      aria-hidden="true"
    >
      <circle
        v-for="c in cells"
        :key="c.key"
        :cx="c.cx"
        :cy="c.cy"
        :r="radius"
        :class="{ on: c.on }"
      />
    </svg>
    <span v-if="label" class="label">{{ label }}</span>
  </div>
</template>

<style scoped>
.dot-field {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.grid {
  display: block;
}
.grid circle {
  fill: #d4d4d4;
}
.grid circle.on {
  fill: #2a2a2a;
}
</style>

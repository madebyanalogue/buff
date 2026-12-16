<script setup lang="ts">
/**
 * Full-width continuous dot-matrix progress field — no segment gaps.
 * Packed dots; left portion lights at full var(--accent) opacity.
 */
const props = withDefaults(defineProps<{
  completed: number
  target: number
  rows?: number
  label?: string
}>(), {
  rows: 4,
  label: 'Progress',
})

const root = ref<HTMLElement | null>(null)
const width = ref(0)

const pitch = 4
const radius = 1.15

let ro: ResizeObserver | null = null

onMounted(() => {
  if (!root.value) return
  ro = new ResizeObserver((entries) => {
    width.value = Math.floor(entries[0]?.contentRect.width ?? 0)
  })
  ro.observe(root.value)
  width.value = Math.floor(root.value.clientWidth)
})

onBeforeUnmount(() => {
  ro?.disconnect()
})

const cols = computed(() => Math.max(1, Math.floor(width.value / pitch)))
const total = computed(() => cols.value * props.rows)
const height = computed(() => props.rows * pitch)

const litCount = computed(() => {
  if (props.target <= 0) return 0
  const ratio = Math.min(1, Math.max(0, props.completed / props.target))
  return Math.round(ratio * total.value)
})

const cells = computed(() => {
  const list: { key: string; cx: number; cy: number; on: boolean }[] = []
  for (let col = 0; col < cols.value; col++) {
    for (let row = 0; row < props.rows; row++) {
      const index = col * props.rows + row
      list.push({
        key: `${col}-${row}`,
        cx: col * pitch + pitch / 2,
        cy: row * pitch + pitch / 2,
        on: index < litCount.value,
      })
    }
  }
  return list
})
</script>

<template>
  <div
    ref="root"
    class="matrix-bar"
    role="meter"
    :aria-label="label"
    :aria-valuenow="Math.round(target <= 0 ? 0 : Math.min(100, (completed / target) * 100))"
    :aria-valuemin="0"
    :aria-valuemax="100"
  >
    <svg
      v-if="width > 0"
      class="grid"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      aria-hidden="true"
    >
      <circle
        v-for="cell in cells"
        :key="cell.key"
        :cx="cell.cx"
        :cy="cell.cy"
        :r="radius"
        :class="{ on: cell.on }"
      />
    </svg>
  </div>
</template>

<style scoped>
.matrix-bar {
  width: 100%;
  line-height: 0;
}
.grid {
  display: block;
  width: 100%;
  height: auto;
}
circle {
  fill: var(--muted);
  opacity: 0.45;
}
circle.on {
  fill: var(--accent);
  opacity: 1;
}
</style>

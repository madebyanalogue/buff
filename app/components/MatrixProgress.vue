<script setup lang="ts">
const props = withDefaults(defineProps<{
  value: number
  max?: number
  cells?: number
  label?: string
}>(), {
  max: 100,
  cells: 10,
  label: undefined,
})

const filled = computed(() => {
  const ratio = props.max <= 0 ? 0 : Math.min(1, props.value / props.max)
  return Math.round(ratio * props.cells)
})

const display = computed(() => {
  if (props.max === 100) return `${Math.round(props.value)}%`
  return `${Math.round(props.value)}/${props.max}`
})
</script>

<template>
  <div class="matrix-progress" role="meter" :aria-valuenow="Math.round(value)" :aria-valuemin="0" :aria-valuemax="max" :aria-label="label || 'Progress'">
    <div class="cells" aria-hidden="true">
      <span
        v-for="i in cells"
        :key="i"
        class="cell"
        :class="{ on: i <= filled }"
        :style="{ animationDelay: `${(i - 1) * 25}ms` }"
      />
    </div>
    <span class="display readout">{{ display }}</span>
  </div>
</template>

<style scoped>
.matrix-progress {
  display: flex;
  align-items: center;
  gap: 10px;
}
.cells {
  display: flex;
  gap: 3px;
  flex: 1;
}
.cell {
  flex: 1;
  height: 10px;
  background: var(--panel-2);
  border: 1px solid var(--rule);
  border-radius: 0;
}
.cell.on {
  background: var(--accent);
  border-color: var(--accent);
  animation: fill-in 180ms ease-out both;
}
.readout {
  font-size: 14px;
  min-width: 3.5ch;
  text-align: right;
  color: var(--accent);
}
@keyframes fill-in {
  from { opacity: 0.3; }
  to { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .cell.on { animation: none; }
}
</style>

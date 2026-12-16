<script setup lang="ts">
/**
 * Discrete set lights: filled = logged, empty = remaining toward target.
 * Excess beyond target stays capped visually; pair with readable numbers.
 */
const props = withDefaults(defineProps<{
  completed: number
  target: number
  size?: number
  showLabel?: boolean
  label?: string
}>(), {
  size: 8,
  showLabel: true,
  label: undefined,
})

const safeTarget = computed(() => Math.max(0, Math.floor(props.target)))
const lit = computed(() => Math.min(Math.max(0, Math.floor(props.completed)), safeTarget.value || Math.max(0, Math.floor(props.completed))))
const dots = computed(() => {
  const n = safeTarget.value
  if (n <= 0) {
    // Optional slot with no target — show completed as lit dots only if any
    const count = Math.min(8, Math.max(0, Math.floor(props.completed)))
    return Array.from({ length: count }, () => true)
  }
  return Array.from({ length: n }, (_, i) => i < lit.value)
})

const excess = computed(() => Math.max(0, Math.floor(props.completed) - safeTarget.value))

const aria = computed(() =>
  props.label
    ?? `${Math.min(props.completed, safeTarget.value || props.completed)} of ${safeTarget.value} sets`,
)
</script>

<template>
  <div
    class="dot-lights"
    role="meter"
    :aria-label="aria"
    :aria-valuenow="Math.min(completed, target || completed)"
    :aria-valuemin="0"
    :aria-valuemax="target || completed || 0"
  >
    <div class="lights" aria-hidden="true">
      <span
        v-for="(on, i) in dots"
        :key="i"
        class="light"
        :class="{ on }"
        :style="{
          width: `${size}px`,
          height: `${size}px`,
          animationDelay: `${i * 35}ms`,
        }"
      />
      <span v-if="!dots.length" class="empty muted">—</span>
    </div>
    <span v-if="showLabel" class="display readout">
      {{ Math.min(completed, target || completed) }}/{{ target }}
      <span v-if="excess" class="excess">+{{ excess }}</span>
    </span>
  </div>
</template>

<style scoped>
.dot-lights {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.lights {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  max-width: 120px;
  justify-content: flex-end;
}
.light {
  border-radius: 50%;
  background: transparent;
  border: 1.5px solid var(--muted);
  flex-shrink: 0;
  opacity: 0.45;
}
.light.on {
  background: var(--accent);
  border-color: var(--accent);
  opacity: 1;
  box-shadow: none;
  animation: lamp-on 200ms ease-out both;
}
.readout {
  font-size: 13px;
  color: var(--text);
  min-width: 3.5ch;
  text-align: right;
  white-space: nowrap;
}
.excess {
  color: var(--muted);
  margin-left: 2px;
}
.empty {
  font-size: 12px;
}
@keyframes lamp-on {
  from { opacity: 0.2; transform: scale(0.7); }
  to { opacity: 1; transform: scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .light.on { animation: none; }
}
</style>

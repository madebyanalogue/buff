<script setup lang="ts">
export type DotPattern = 'lift' | 'cardio' | 'mobility' | 'check' | 'timer' | 'progress' | 'today' | 'week' | 'session' | 'library' | 'history' | 'programmes' | 'lamp' | 'lampOff' | 'block' | 'search' | 'settings' | 'info' | 'infoOn' | 'chevron' | 'plus' | 'minus'

const props = withDefaults(defineProps<{
  name: DotPattern
  size?: number
  label?: string
  active?: boolean
  animate?: boolean
}>(), {
  size: 22,
  label: undefined,
  active: false,
  animate: true,
})

/** Named 7x7 patterns — 1 = lit cell */
const PATTERNS: Record<DotPattern, number[]> = {
  lift: [
    0,0,1,1,1,0,0,
    0,0,0,1,0,0,0,
    0,0,0,1,0,0,0,
    0,1,1,1,1,1,0,
    0,0,0,1,0,0,0,
    0,0,0,1,0,0,0,
    0,0,1,1,1,0,0,
  ],
  cardio: [
    0,1,0,0,0,1,0,
    1,1,1,0,1,1,1,
    1,1,1,1,1,1,1,
    0,1,1,1,1,1,0,
    0,0,1,1,1,0,0,
    0,0,0,1,0,0,0,
    0,0,0,0,0,0,0,
  ],
  mobility: [
    0,0,0,1,0,0,0,
    0,0,1,1,1,0,0,
    0,1,0,1,0,1,0,
    1,0,0,1,0,0,1,
    0,0,0,1,0,0,0,
    0,0,1,0,1,0,0,
    0,1,0,0,0,1,0,
  ],
  check: [
    0,0,0,0,0,0,0,
    0,0,0,0,0,1,0,
    0,0,0,0,1,0,0,
    1,0,0,1,0,0,0,
    0,1,1,0,0,0,0,
    0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,
  ],
  timer: [
    0,0,1,1,1,0,0,
    0,1,0,0,0,1,0,
    1,0,0,1,0,0,1,
    1,0,0,1,0,0,1,
    1,0,0,0,0,0,1,
    0,1,0,0,0,1,0,
    0,0,1,1,1,0,0,
  ],
  progress: [
    1,0,0,0,0,0,0,
    1,1,0,0,0,0,0,
    1,1,1,0,0,0,0,
    1,1,1,1,0,0,0,
    1,1,1,1,1,0,0,
    1,1,1,1,1,1,0,
    1,1,1,1,1,1,1,
  ],
  today: [
    0,1,1,1,1,1,0,
    1,0,0,0,0,0,1,
    1,0,1,1,1,0,1,
    1,0,1,0,1,0,1,
    1,0,1,1,1,0,1,
    1,0,0,0,0,0,1,
    0,1,1,1,1,1,0,
  ],
  /** Calendar */
  week: [
    0,1,0,0,0,1,0,
    1,1,1,1,1,1,1,
    1,0,0,0,0,0,1,
    1,0,1,0,1,0,1,
    1,0,1,0,1,0,1,
    1,0,0,0,0,0,1,
    1,1,1,1,1,1,1,
  ],
  session: [
    0,0,0,1,0,0,0,
    0,0,1,1,1,0,0,
    0,1,1,1,1,1,0,
    1,1,1,1,1,1,1,
    0,1,1,1,1,1,0,
    0,0,1,1,1,0,0,
    0,0,0,1,0,0,0,
  ],
  library: [
    1,1,1,1,1,1,1,
    1,0,0,0,0,0,1,
    1,0,1,1,1,0,1,
    1,0,0,0,0,0,1,
    1,0,1,1,1,0,1,
    1,0,0,0,0,0,1,
    1,1,1,1,1,1,1,
  ],
  /** Four programme tiles */
  programmes: [
    1,1,1,0,1,1,1,
    1,0,1,0,1,0,1,
    1,1,1,0,1,1,1,
    0,0,0,0,0,0,0,
    1,1,1,0,1,1,1,
    1,0,1,0,1,0,1,
    1,1,1,0,1,1,1,
  ],
  history: [
    0,0,1,1,1,0,0,
    0,1,0,0,0,1,0,
    1,0,1,0,0,0,1,
    1,0,1,1,0,0,1,
    1,0,0,0,0,0,1,
    0,1,0,0,0,1,0,
    0,0,1,1,1,0,0,
  ],
  /** Filled circle */
  lamp: [
    0,0,1,1,1,0,0,
    0,1,1,1,1,1,0,
    1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,
    0,1,1,1,1,1,0,
    0,0,1,1,1,0,0,
  ],
  /** Circle outline */
  lampOff: [
    0,0,1,1,1,0,0,
    0,1,0,0,0,1,0,
    1,0,0,0,0,0,1,
    1,0,0,0,0,0,1,
    1,0,0,0,0,0,1,
    0,1,0,0,0,1,0,
    0,0,1,1,1,0,0,
  ],
  /** Solid rectangle block of dots (for progress bars) */
  block: [
    1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,
  ],
  /** Magnifying glass */
  search: [
    0,1,1,1,0,0,0,
    1,0,0,0,1,0,0,
    1,0,0,0,1,0,0,
    0,1,1,1,0,0,0,
    0,0,0,0,1,0,0,
    0,0,0,0,0,1,0,
    0,0,0,0,0,0,0,
  ],
  /** Bar chart — five bars, vertically centred */
  settings: [
    0,0,0,0,0,0,0,
    0,0,0,0,0,0,1,
    0,0,0,0,0,1,1,
    0,0,0,0,1,1,1,
    0,0,0,1,1,1,1,
    0,0,1,1,1,1,1,
    0,0,0,0,0,0,0,
  ],
  /** Square outline — vertically centred */
  info: [
    0,0,0,0,0,0,0,
    0,0,1,1,1,1,1,
    0,0,1,0,0,0,1,
    0,0,1,0,0,0,1,
    0,0,1,0,0,0,1,
    0,0,1,1,1,1,1,
    0,0,0,0,0,0,0,
  ],
  /** Square + center — vertically centred */
  infoOn: [
    0,0,0,0,0,0,0,
    0,0,1,1,1,1,1,
    0,0,1,0,0,0,1,
    0,0,1,0,1,0,1,
    0,0,1,0,0,0,1,
    0,0,1,1,1,1,1,
    0,0,0,0,0,0,0,
  ],
  /** Right-pointing chevron */
  chevron: [
    0,0,0,0,0,0,0,
    0,0,1,0,0,0,0,
    0,0,0,1,0,0,0,
    0,0,0,0,1,0,0,
    0,0,0,1,0,0,0,
    0,0,1,0,0,0,0,
    0,0,0,0,0,0,0,
  ],
  /** Plus */
  plus: [
    0,0,0,1,0,0,0,
    0,0,0,1,0,0,0,
    0,0,0,1,0,0,0,
    1,1,1,1,1,1,1,
    0,0,0,1,0,0,0,
    0,0,0,1,0,0,0,
    0,0,0,1,0,0,0,
  ],
  /** Minus */
  minus: [
    0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,
    1,1,1,1,1,1,1,
    0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,
  ],
}


const cells = computed(() => PATTERNS[props.name])
const gap = 1.5
const cell = computed(() => (props.size - gap * 6) / 7)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 7 7"
    role="img"
    :aria-label="label || name"
    class="dot-matrix"
    :class="{ active, animate }"
  >
    <circle
      v-for="(on, i) in cells"
      :key="i"
      :cx="(i % 7) + 0.5"
      :cy="Math.floor(i / 7) + 0.5"
      r="0.32"
      :fill="on ? 'currentColor' : 'transparent'"
      :class="{ lit: !!on && animate }"
      :style="on && animate ? { animationDelay: `${(i % 7) * 30}ms` } : undefined"
    />
  </svg>
</template>

<style scoped>
.dot-matrix {
  color: var(--muted);
  display: block;
  flex-shrink: 0;
}
.dot-matrix.active {
  color: var(--accent);
}
.animate .lit {
  animation: dot-in 220ms ease-out both;
}
@keyframes dot-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .animate .lit { animation: none; }
}
</style>

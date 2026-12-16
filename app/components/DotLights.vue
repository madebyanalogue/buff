<script setup lang="ts">
/**
 * Discrete progress lights.
 * - matrix: packed dot tiles matching DotMatrixBar pitch/radius
 * - dots: small CSS circles
 * - bar: full-width continuous DotMatrixBar
 */
const props = withDefaults(defineProps<{
  completed: number
  target: number
  size?: number
  showLabel?: boolean
  label?: string
  interactive?: boolean
  /** Per-light on/off; when set, interactive clicks toggle that index instead of filling sequentially. */
  litStates?: boolean[] | null
  variant?: 'matrix' | 'dots' | 'bar'
  /** Fill completed lights from the right instead of the left. */
  rtl?: boolean
}>(), {
  size: undefined,
  showLabel: false,
  label: undefined,
  interactive: false,
  litStates: null,
  variant: 'matrix',
  rtl: false,
})

const emit = defineEmits<{
  setCompleted: [count: number]
  toggleLight: [index: number]
}>()

/** Same metrics as DotMatrixBar so set lights match strength coverage. */
const PITCH = 4
const RADIUS = 1.15
const MATRIX_ROWS = 4
const MATRIX_COLS = 4
const matrixSize = MATRIX_COLS * PITCH
/** 4×4 tile with corners dropped so the light reads as a circle. */
const matrixCells = Array.from({ length: MATRIX_ROWS * MATRIX_COLS }, (_, i) => {
  const col = i % MATRIX_COLS
  const row = Math.floor(i / MATRIX_COLS)
  const corner =
    (row === 0 && col === 0)
    || (row === 0 && col === MATRIX_COLS - 1)
    || (row === MATRIX_ROWS - 1 && col === 0)
    || (row === MATRIX_ROWS - 1 && col === MATRIX_COLS - 1)
  if (corner) return null
  return {
    cx: col * PITCH + PITCH / 2,
    cy: row * PITCH + PITCH / 2,
  }
}).filter((cell): cell is { cx: number; cy: number } => cell != null)

const iconSize = computed(() => props.size ?? (props.variant === 'dots' ? 8 : matrixSize))

const safeTarget = computed(() => Math.max(0, Math.floor(props.target)))
const lit = computed(() =>
  Math.min(Math.max(0, Math.floor(props.completed)), safeTarget.value || Math.max(0, Math.floor(props.completed))),
)

const dots = computed(() => {
  const n = safeTarget.value
  if (n <= 0) {
    const count = Math.min(8, Math.max(0, Math.floor(props.completed)))
    return Array.from({ length: count }, () => true)
  }
  if (props.litStates && props.litStates.length > 0) {
    if (props.rtl) {
      return Array.from({ length: n }, (_, visual) => !!props.litStates![n - 1 - visual])
    }
    return Array.from({ length: n }, (_, i) => !!props.litStates![i])
  }
  if (props.rtl) {
    return Array.from({ length: n }, (_, visual) => visual >= n - lit.value)
  }
  return Array.from({ length: n }, (_, i) => i < lit.value)
})

const excess = computed(() => Math.max(0, Math.floor(props.completed) - safeTarget.value))

const aria = computed(() =>
  props.label
    ?? `${Math.min(props.completed, safeTarget.value || props.completed)} of ${safeTarget.value} sets`,
)

function onLightClick(index: number) {
  if (!props.interactive || safeTarget.value <= 0) return
  const n = safeTarget.value
  if (props.litStates) {
    emit('toggleLight', props.rtl ? n - 1 - index : index)
    return
  }
  if (props.rtl) {
    const on = index >= n - props.completed
    const next = on ? n - index - 1 : n - index
    emit('setCompleted', Math.max(0, next))
    return
  }
  const next = props.completed > index ? index : index + 1
  emit('setCompleted', next)
}
</script>

<template>
  <div
    class="dot-lights"
    :class="{
      interactive,
      dots: variant === 'dots',
      bar: variant === 'bar',
      matrix: variant === 'matrix',
    }"
    :role="variant === 'bar' ? undefined : (interactive ? 'group' : 'meter')"
    :aria-label="variant === 'bar' ? undefined : aria"
    :aria-valuenow="variant === 'bar' || interactive ? undefined : Math.min(completed, target || completed)"
    :aria-valuemin="variant === 'bar' || interactive ? undefined : 0"
    :aria-valuemax="variant === 'bar' || interactive ? undefined : (target || completed || 0)"
  >
    <DotMatrixBar
      v-if="variant === 'bar'"
      :completed="completed"
      :target="Math.max(1, target)"
      :label="aria"
    />
    <div v-else class="lights">
      <button
        v-for="(on, i) in dots"
        :key="i"
        type="button"
        class="light"
        :class="{ on, clickable: interactive }"
        :disabled="!interactive"
        :aria-label="interactive ? `Set ${(rtl ? target - i : i + 1)} of ${target}` : undefined"
        :aria-pressed="interactive ? on : undefined"
        :tabindex="interactive ? 0 : -1"
        :style="variant === 'dots' ? { width: `${iconSize}px`, height: `${iconSize}px` } : undefined"
        @click.stop="onLightClick(i)"
      >
        <svg
          v-if="variant === 'matrix'"
          class="matrix-tile"
          :width="matrixSize"
          :height="matrixSize"
          :viewBox="`0 0 ${matrixSize} ${matrixSize}`"
          aria-hidden="true"
        >
          <circle
            v-for="(cell, ci) in matrixCells"
            :key="ci"
            :cx="cell.cx"
            :cy="cell.cy"
            :r="RADIUS"
            :class="{ on }"
          />
        </svg>
      </button>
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
.dot-lights.bar {
  display: flex;
  width: 100%;
}
.lights {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  max-width: none;
  justify-content: flex-end;
  flex-shrink: 0;
}
.dots .lights {
  gap: 4px;
}
.matrix .lights {
  gap: 4px;
}
.light {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  min-width: unset;
  min-height: unset;
  flex-shrink: 0;
  color: var(--muted);
  opacity: 1;
}
.matrix-tile {
  display: block;
}
.matrix-tile circle {
  fill: var(--muted);
  opacity: 0.45;
}
.matrix-tile circle.on {
  fill: var(--accent);
  opacity: 1;
}
.dots .light {
  border-radius: 50%;
  background: transparent;
  border: 1.5px solid var(--muted);
  opacity: 0.45;
  box-sizing: content-box;
}
.light.on {
  color: var(--accent);
}
.dots .light.on {
  background: var(--accent);
  border-color: var(--accent);
  opacity: 1;
}
.light:disabled:not(.clickable) {
  cursor: default;
}
.light.clickable {
  cursor: pointer;
}
.light.clickable:focus,
.light.clickable:focus-visible {
  outline: none;
}
.readout {
  font-size: 13px;
  color: var(--text);
  min-width: 3.5ch;
  text-align: right;
  white-space: nowrap;
  pointer-events: none;
}
.excess {
  color: var(--muted);
  margin-left: 2px;
}
.empty {
  font-size: 12px;
}
</style>

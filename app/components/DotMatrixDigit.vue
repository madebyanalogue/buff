<script setup lang="ts">
/**
 * Portrait 5×9 dot-matrix glyph — fixed size so timer digits never reflow.
 * Supports 0–9, colon, and blank.
 */
export type MatrixGlyph = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ':' | ' '

const props = withDefaults(defineProps<{
  value: MatrixGlyph | string
  /** Dot pitch in px (matches DotMatrixBar default when 4). */
  pitch?: number
  /** Circle radius in viewBox units. */
  radius?: number
}>(), {
  pitch: 4,
  radius: 1.15,
})

const COLS = 5
const ROWS = 9

/** Row-major 5×9 patterns */
const GLYPHS: Record<MatrixGlyph, number[]> = {
  ' ': Array.from({ length: COLS * ROWS }, () => 0),
  '0': [
    0,1,1,1,0,
    1,0,0,0,1,
    1,0,0,0,1,
    1,0,0,0,1,
    1,0,0,0,1,
    1,0,0,0,1,
    1,0,0,0,1,
    1,0,0,0,1,
    0,1,1,1,0,
  ],
  '1': [
    0,0,1,0,0,
    0,1,1,0,0,
    0,0,1,0,0,
    0,0,1,0,0,
    0,0,1,0,0,
    0,0,1,0,0,
    0,0,1,0,0,
    0,0,1,0,0,
    0,1,1,1,0,
  ],
  '2': [
    0,1,1,1,0,
    1,0,0,0,1,
    0,0,0,0,1,
    0,0,0,1,0,
    0,0,1,0,0,
    0,1,0,0,0,
    1,0,0,0,0,
    1,0,0,0,0,
    1,1,1,1,1,
  ],
  '3': [
    0,1,1,1,0,
    1,0,0,0,1,
    0,0,0,0,1,
    0,0,0,0,1,
    0,1,1,1,0,
    0,0,0,0,1,
    0,0,0,0,1,
    1,0,0,0,1,
    0,1,1,1,0,
  ],
  '4': [
    0,0,0,1,0,
    0,0,1,1,0,
    0,1,0,1,0,
    1,0,0,1,0,
    1,0,0,1,0,
    1,1,1,1,1,
    0,0,0,1,0,
    0,0,0,1,0,
    0,0,0,1,0,
  ],
  '5': [
    1,1,1,1,1,
    1,0,0,0,0,
    1,0,0,0,0,
    1,1,1,1,0,
    0,0,0,0,1,
    0,0,0,0,1,
    0,0,0,0,1,
    1,0,0,0,1,
    0,1,1,1,0,
  ],
  '6': [
    0,1,1,1,0,
    1,0,0,0,1,
    1,0,0,0,0,
    1,0,0,0,0,
    1,1,1,1,0,
    1,0,0,0,1,
    1,0,0,0,1,
    1,0,0,0,1,
    0,1,1,1,0,
  ],
  '7': [
    1,1,1,1,1,
    0,0,0,0,1,
    0,0,0,1,0,
    0,0,0,1,0,
    0,0,1,0,0,
    0,0,1,0,0,
    0,1,0,0,0,
    0,1,0,0,0,
    0,1,0,0,0,
  ],
  '8': [
    0,1,1,1,0,
    1,0,0,0,1,
    1,0,0,0,1,
    1,0,0,0,1,
    0,1,1,1,0,
    1,0,0,0,1,
    1,0,0,0,1,
    1,0,0,0,1,
    0,1,1,1,0,
  ],
  '9': [
    0,1,1,1,0,
    1,0,0,0,1,
    1,0,0,0,1,
    1,0,0,0,1,
    0,1,1,1,1,
    0,0,0,0,1,
    0,0,0,0,1,
    1,0,0,0,1,
    0,1,1,1,0,
  ],
  ':': [
    0,0,0,0,0,
    0,0,0,0,0,
    0,0,1,0,0,
    0,0,1,0,0,
    0,0,0,0,0,
    0,0,1,0,0,
    0,0,1,0,0,
    0,0,0,0,0,
    0,0,0,0,0,
  ],
}

const glyph = computed((): MatrixGlyph => {
  const v = props.value
  if (v === ':' || v === ' ' || (v.length === 1 && v >= '0' && v <= '9')) {
    return v as MatrixGlyph
  }
  return ' '
})

const cells = computed(() => GLYPHS[glyph.value])
const width = computed(() => COLS * props.pitch)
const height = computed(() => ROWS * props.pitch)
const isColon = computed(() => glyph.value === ':')
</script>

<template>
  <svg
    class="matrix-digit"
    :class="{ colon: isColon }"
    :width="width"
    :height="height"
    :viewBox="`0 0 ${width} ${height}`"
    role="img"
    :aria-label="glyph === ' ' ? undefined : glyph"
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
.matrix-digit {
  display: block;
  flex-shrink: 0;
  color: inherit;
}
.matrix-digit circle {
  fill: currentColor;
  opacity: 0;
}
.matrix-digit circle.on {
  opacity: 1;
}
</style>

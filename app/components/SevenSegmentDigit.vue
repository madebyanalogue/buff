<script setup lang="ts">
/**
 * Pixel-grid Casio 7-segment digit — integer coords, 1 CSS px = 1 viewBox unit.
 * Segments: a(top) b(ur) c(lr) d(bot) e(ll) f(ul) g(mid)
 */
export type SegGlyph = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ':' | ' '

const props = defineProps<{
  value: SegGlyph | string
}>()

const ON: Record<string, ReadonlySet<string>> = {
  '0': new Set(['a', 'b', 'c', 'd', 'e', 'f']),
  '1': new Set(['b', 'c']),
  '2': new Set(['a', 'b', 'd', 'e', 'g']),
  '3': new Set(['a', 'b', 'c', 'd', 'g']),
  '4': new Set(['b', 'c', 'f', 'g']),
  '5': new Set(['a', 'c', 'd', 'f', 'g']),
  '6': new Set(['a', 'c', 'd', 'e', 'f', 'g']),
  '7': new Set(['a', 'b', 'c']),
  '8': new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g']),
  '9': new Set(['a', 'b', 'c', 'd', 'f', 'g']),
}

const SEGS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'] as const

/**
 * 20×32 cell on a 1px grid. Segment thickness 3, 1px mitre gaps.
 */
const PATHS: Record<(typeof SEGS)[number], string> = {
  a: 'M4 1 L6 0 L14 0 L16 1 L14 3 L6 3 Z',
  b: 'M17 2 L19 4 L19 12 L17 14 L15 12 L15 4 Z',
  c: 'M17 18 L19 20 L19 28 L17 30 L15 28 L15 20 Z',
  d: 'M4 31 L6 29 L14 29 L16 31 L14 32 L6 32 Z',
  e: 'M3 18 L5 20 L5 28 L3 30 L1 28 L1 20 Z',
  f: 'M3 2 L5 4 L5 12 L3 14 L1 12 L1 4 Z',
  g: 'M4 15 L6 14 L14 14 L16 15 L14 17 L6 17 Z',
}

const glyph = computed(() => {
  const v = String(props.value)
  if (v === ':' || v === ' ' || (v.length === 1 && v >= '0' && v <= '9')) return v as SegGlyph
  return ' '
})

const isColon = computed(() => glyph.value === ':')
const active = computed(() => ON[glyph.value] ?? new Set<string>())
</script>

<template>
  <svg
    v-if="isColon"
    class="seg-digit colon"
    viewBox="0 0 8 33"
    width="8"
    height="33"
    shape-rendering="crispEdges"
    role="img"
    aria-label=":"
    aria-hidden="true"
  >
    <rect class="seg on" x="2" y="9" width="4" height="4" />
    <rect class="seg on" x="2" y="20" width="4" height="4" />
  </svg>
  <svg
    v-else
    class="seg-digit"
    viewBox="0 0 20 33"
    width="20"
    height="33"
    shape-rendering="crispEdges"
    role="img"
    :aria-label="glyph === ' ' ? undefined : glyph"
    aria-hidden="true"
  >
    <path
      v-for="id in SEGS"
      v-show="glyph !== ' '"
      :key="id"
      class="seg"
      :class="{ on: active.has(id) }"
      :d="PATHS[id]"
    />
  </svg>
</template>

<style scoped>
.seg-digit {
  display: block;
  flex-shrink: 0;
  overflow: visible;
}
.seg {
  fill: #cfcfcf;
}
.seg.on {
  fill: #2a2a2a;
}
</style>

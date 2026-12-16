<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: string
  disabled?: boolean
  label?: string
}>(), {
  disabled: false,
  label: 'Programme',
})

const emit = defineEmits<{
  'update:modelValue': [id: string]
}>()

const buff = useBuffStore()
const programmes = computed(() => buff.allProgrammes)
const selected = computed(() => buff.resolveProgramme(props.modelValue))

function select(id: string) {
  if (props.disabled || id === props.modelValue) return
  emit('update:modelValue', id)
}
</script>

<template>
  <div class="programme-picker">
    <div class="row between head">
      <span class="label">{{ label }}</span>
      <span class="focus muted">{{ selected.focus }}</span>
    </div>
    <p class="desc muted">{{ selected.description }}</p>
    <div
      class="programme-chips"
      role="tablist"
      aria-label="Weekly programme"
    >
      <button
        v-for="prog in programmes"
        :key="prog.id"
        type="button"
        class="programme-chip"
        role="tab"
        :aria-selected="modelValue === prog.id"
        :class="{ selected: modelValue === prog.id }"
        :disabled="disabled"
        :style="{ '--prog': prog.color }"
        @click="select(prog.id)"
      >
        <span class="programme-chip-dot" aria-hidden="true" />
        <span class="programme-chip-label">{{ prog.name }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.programme-picker {
  margin: 8px 0 4px;
}
.head {
  margin-bottom: 2px;
}
.focus {
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.desc {
  margin: 0 0 8px;
  font-size: 12px;
}
.programme-chips {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.programme-chips::-webkit-scrollbar {
  display: none;
}
.programme-chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: 0 0 auto;
  min-width: 0;
  min-height: 36px;
  padding: 0 12px 0 10px;
  border: 0;
  background: transparent;
  color: var(--muted);
  transition: color 180ms ease;
}
.programme-chip:hover:not(:disabled) {
  color: var(--text);
}
.programme-chip.selected {
  color: var(--text);
}
.programme-chip.selected::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 0;
  height: 2px;
  background: var(--prog, var(--accent));
}
.programme-chip:disabled {
  opacity: 0.45;
}
.programme-chip-dot {
  width: 7px;
  height: 7px;
  flex-shrink: 0;
  background: var(--prog, var(--muted));
}
.programme-chip-label {
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}
.programme-chip.selected .programme-chip-label {
  font-weight: 600;
  color: var(--prog, var(--accent));
}
</style>

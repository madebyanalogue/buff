<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: string
  disabled?: boolean
  label?: string
}>(), {
  disabled: false,
  label: 'This week’s programme',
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

const selectedTitle = computed(() => {
  const name = selected.value.name
  if (!name) return name
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()
})
</script>

<template>
  <div
    class="programme-picker panel"
    :style="{ '--prog': selected.color, '--accent': selected.color }"
  >
    <div class="label">{{ label }}</div>
    <div class="display programme-title">{{ selectedTitle }}</div>
    <p class="focus">{{ selected.focus }}</p>
    <p v-if="selected.description" class="desc muted">{{ selected.description }}</p>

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
        <span class="programme-chip-label">{{ prog.code ? `${prog.code} ${prog.name}` : prog.name }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.programme-picker {
  margin: 12px 0 8px;
  border-left: 2px solid var(--prog, var(--accent));
  padding-left: 14px;
}
.programme-title {
  font-size: 32px;
  letter-spacing: 0;
  line-height: 1;
  margin: 4px 0 6px;
  color: var(--prog, var(--accent));
  text-transform: none;
}
.focus {
  margin: 0 0 6px;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: var(--text);
}
.desc {
  margin: 0 0 12px;
  font-size: 12px;
}
.programme-chips {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  margin-top: 4px;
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

<script setup lang="ts">
import {
  CATEGORY_COLOR,
  CATEGORY_LABEL,
  CATEGORY_ORDER,
  categoryFromMovement,
  groupExercises,
} from '../../shared/categories'
import type { SlotCategory } from '../../shared/types'

const buff = useBuffStore()
const q = ref('')
const categoryFilter = ref<'all' | SlotCategory>('all')
const openId = ref<string | null>(null)

const slotById = computed(() => Object.fromEntries(buff.slots.map((s) => [s.id, s])))

const filtered = computed(() => {
  const query = q.value.trim().toLowerCase()
  return buff.exercises
    .filter((e) => {
      if (categoryFilter.value === 'all') return true
      const cat = e.slotId && slotById.value[e.slotId]
        ? slotById.value[e.slotId]!.category
        : categoryFromMovement(e.movement)
      return cat === categoryFilter.value
    })
    .filter((e) => !query || e.name.toLowerCase().includes(query) || e.equipment.toLowerCase().includes(query))
})

const grouped = computed(() => groupExercises(filtered.value, slotById.value))

const openSheet = computed(() => {
  if (!openId.value) return { exercise: null, guide: null }
  const exercise = buff.exerciseMap[openId.value] ?? null
  const guide = exercise ? buff.guideMap[exercise.guideId] ?? null : null
  return { exercise, guide }
})

async function toggleEnabled(exId: string, event: Event) {
  event.stopPropagation()
  const ex = buff.exerciseMap[exId]
  if (!ex) return
  await buff.updateExercise(exId, { enabled: !ex.enabled })
}
</script>

<template>
  <div>
    <h1 class="page-title">Library</h1>
    <input v-model="q" type="search" placeholder="Search movement or equipment" aria-label="Search exercises">
    <div class="row" style="flex-wrap:wrap;margin-top:8px">
      <button
        type="button"
        :class="{ accent: categoryFilter === 'all' }"
        @click="categoryFilter = 'all'"
      >
        all
      </button>
      <button
        v-for="cat in CATEGORY_ORDER"
        :key="cat"
        type="button"
        class="cat-filter"
        :class="{ selected: categoryFilter === cat }"
        :style="{
          '--cat': CATEGORY_COLOR[cat],
          ...(categoryFilter === cat
            ? { background: CATEGORY_COLOR[cat], borderColor: CATEGORY_COLOR[cat], color: '#101110' }
            : { borderColor: CATEGORY_COLOR[cat], color: CATEGORY_COLOR[cat] }),
        }"
        @click="categoryFilter = cat"
      >
        {{ cat }}
      </button>
    </div>

    <template v-for="group in grouped" :key="group.category">
      <div class="cat-heading" :style="{ '--cat': CATEGORY_COLOR[group.category] }">
        {{ CATEGORY_LABEL[group.category] }}
      </div>
      <div class="stack">
        <div
          v-for="ex in group.items"
          :key="ex.id"
          class="panel cat-rail card"
          :class="{ disabled: !ex.enabled }"
          :style="{ '--cat': CATEGORY_COLOR[group.category] }"
        >
          <button type="button" class="card-open" @click="openId = ex.id">
            <div>{{ ex.name }}</div>
            <div class="label">
              <template v-if="ex.trackingType === 'duration'">Timed</template>
              <template v-else-if="ex.repMin != null">{{ ex.repMin }}–{{ ex.repMax }} reps</template>
              <template v-else>{{ ex.trackingType }}</template>
              ·
              <template v-if="ex.weightMode === 'bodyweight'">BW</template>
              <template v-else-if="ex.currentWeightKg != null">{{ ex.currentWeightKg }} kg</template>
              <template v-else>weight unset</template>
            </div>
          </button>
          <button
            type="button"
            class="enable-toggle"
            :class="{ on: ex.enabled }"
            :aria-pressed="ex.enabled"
            :aria-label="ex.enabled ? `Disable ${ex.name}` : `Enable ${ex.name}`"
            :style="{ '--toggle': CATEGORY_COLOR[group.category] }"
            @click="toggleEnabled(ex.id, $event)"
          >
            <span class="enable-knob" aria-hidden="true" />
          </button>
        </div>
      </div>
    </template>

    <ExerciseGuideSheet
      :exercise="openSheet.exercise"
      :guide="openSheet.guide"
      @close="openId = null"
    />
  </div>
</template>

<style scoped>
.cat-filter.selected {
  font-weight: 600;
}
.card {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  min-height: 64px;
}
.card.disabled {
  opacity: 0.55;
}
.card-open {
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: 1;
  min-width: 0;
  text-align: left;
  border: 0;
  background: transparent;
  padding: 0;
  min-height: auto;
}
.enable-toggle {
  --toggle: var(--accent);
  position: relative;
  width: 34px;
  height: 16px;
  min-width: 34px;
  min-height: 16px;
  padding: 0;
  flex-shrink: 0;
  border: 0;
  border-radius: 32px;
  background: var(--panel-2);
  transition:
    background-color 280ms cubic-bezier(0.4, 0, 0.2, 1),
    box-shadow 280ms cubic-bezier(0.4, 0, 0.2, 1);
}
.enable-toggle.on {
  background: #333;
}
.enable-knob {
  position: absolute;
  top: 2px;
  left: 1px;
  width: 15px;
  height: 12px;
  background: #fff;
  border-radius: 31px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  transition: transform 320ms cubic-bezier(0.34, 1.4, 0.64, 1);
  will-change: transform;
}
.enable-toggle.on .enable-knob {
  /* track 34px - knob 15px - 1px right inset = 18px */
  transform: translateX(17px);
  background: #fff;
}
.enable-toggle:active .enable-knob {
  width: 17px;
}
.enable-toggle.on:active .enable-knob {
  transform: translateX(15px);
}
@media (prefers-reduced-motion: reduce) {
  .enable-toggle,
  .enable-knob {
    transition: none;
  }
}
</style>

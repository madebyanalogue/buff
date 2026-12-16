<script setup lang="ts">
import {
  CATEGORY_COLOR,
  CATEGORY_LABEL,
  CATEGORY_ORDER,
  categoryFromMovement,
  groupExercises,
} from '../../shared/categories'
import {
  PROGRAMMES,
  filterExercisesForProgramme,
  getProgramme,
} from '../../shared/programmes'
import type { SlotCategory } from '../../shared/types'

type ProgrammeFilter = 'all' | string
type TypeFilter = 'all' | SlotCategory

const buff = useBuffStore()
const q = ref('')
const searchOpen = ref(false)
const searchInput = ref<HTMLInputElement | null>(null)
const programmeFilter = ref<ProgrammeFilter>('all')
const typeFilter = ref<TypeFilter>('all')
const openId = ref<string | null>(null)

const slotById = computed(() => Object.fromEntries(buff.slots.map((s) => [s.id, s])))

const browsingProgramme = computed(() =>
  programmeFilter.value === 'all' ? null : getProgramme(programmeFilter.value),
)

const filtered = computed(() => {
  const query = q.value.trim().toLowerCase()
  let list = buff.exercises

  if (programmeFilter.value !== 'all') {
    list = filterExercisesForProgramme(list, programmeFilter.value)
  }

  if (typeFilter.value !== 'all') {
    const cat = typeFilter.value
    list = list.filter((e) => {
      const resolved = e.slotId && slotById.value[e.slotId]
        ? slotById.value[e.slotId]!.category
        : categoryFromMovement(e.movement)
      return resolved === cat
    })
  }

  return list.filter(
    (e) => !query || e.name.toLowerCase().includes(query) || e.equipment.toLowerCase().includes(query),
  )
})

const grouped = computed(() => groupExercises(filtered.value, slotById.value))

const bannerTitle = computed(() => {
  const prog = browsingProgramme.value?.name ?? 'All programmes'
  if (typeFilter.value === 'all') return prog
  return `${prog} · ${CATEGORY_LABEL[typeFilter.value]}`
})

const exerciseCount = computed(() => filtered.value.filter((e) => e.enabled).length)

const bannerMeta = computed(() => {
  if (!browsingProgramme.value) return ''
  return `${browsingProgramme.value.focus} · ${browsingProgramme.value.description}`
})

const showCategoryHeadings = computed(() => typeFilter.value === 'all')

const bannerColor = computed(() => {
  if (typeFilter.value !== 'all') return CATEGORY_COLOR[typeFilter.value]
  return browsingProgramme.value?.color ?? 'var(--accent)'
})

const openSheet = computed(() => {
  if (!openId.value) return { exercise: null, guide: null }
  const exercise = buff.exerciseMap[openId.value] ?? null
  const guide = exercise ? buff.guideMap[exercise.guideId] ?? null : null
  return { exercise, guide }
})

function programmeShortLabel(name: string) {
  const match = name.match(/\b([A-D])\b/i)
  return match?.[1]?.toUpperCase() ?? name
}

async function toggleEnabled(exId: string, event: Event) {
  event.stopPropagation()
  const ex = buff.exerciseMap[exId]
  if (!ex) return
  await buff.updateExercise(exId, { enabled: !ex.enabled })
}

async function toggleSearch() {
  searchOpen.value = !searchOpen.value
  if (searchOpen.value) {
    await nextTick()
    searchInput.value?.focus()
  } else {
    q.value = ''
  }
}

function onSearchKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    searchOpen.value = false
    q.value = ''
  }
}
</script>

<template>
  <div class="library-page">
    <div class="row between title-row">
      <h1 class="page-title">Library</h1>
      <button
        type="button"
        class="search-toggle"
        :class="{ active: searchOpen || !!q }"
        :aria-expanded="searchOpen"
        :aria-label="searchOpen ? 'Close search' : 'Search exercises'"
        @click="toggleSearch"
      >
        <DotMatrixIcon name="search" :active="searchOpen || !!q" :size="22" />
      </button>
    </div>
    <div v-if="searchOpen" class="search-panel">
      <input
        ref="searchInput"
        v-model="q"
        type="search"
        placeholder="Search movement or equipment"
        aria-label="Search exercises"
        @keydown="onSearchKeydown"
      >
    </div>

    <div class="label filter-label">Programme</div>
    <div class="filter-modes" role="tablist" aria-label="Browse by programme">
      <button
        type="button"
        class="mode-btn"
        role="tab"
        :aria-selected="programmeFilter === 'all'"
        :class="{ selected: programmeFilter === 'all' }"
        @click="programmeFilter = 'all'"
      >
        All
      </button>
      <button
        v-for="prog in PROGRAMMES"
        :key="prog.id"
        type="button"
        class="mode-btn"
        role="tab"
        :aria-selected="programmeFilter === prog.id"
        :class="{ selected: programmeFilter === prog.id }"
        :aria-label="prog.name"
        @click="programmeFilter = prog.id"
      >
        {{ programmeShortLabel(prog.name) }}
      </button>
    </div>

    <div class="label filter-label">Type</div>
    <div
      class="cat-filters"
      role="tablist"
      aria-label="Browse by type"
    >
      <button
        type="button"
        class="cat-chip"
        role="tab"
        :aria-selected="typeFilter === 'all'"
        :class="{ selected: typeFilter === 'all' }"
        :style="{ '--cat': 'var(--accent)' }"
        @click="typeFilter = 'all'"
      >
        <span class="cat-chip-dot all" aria-hidden="true" />
        <span class="cat-chip-label">All</span>
      </button>
      <button
        v-for="cat in CATEGORY_ORDER"
        :key="cat"
        type="button"
        class="cat-chip"
        role="tab"
        :aria-selected="typeFilter === cat"
        :class="{ selected: typeFilter === cat }"
        :style="{ '--cat': CATEGORY_COLOR[cat] }"
        @click="typeFilter = cat"
      >
        <span class="cat-chip-dot" aria-hidden="true" />
        <span class="cat-chip-label">{{ CATEGORY_LABEL[cat] }}</span>
      </button>
    </div>

    <div class="programme-banner" :style="{ '--prog': bannerColor }">
      <div class="programme-banner-title">
        {{ bannerTitle }}
        <span class="display title-count" aria-live="polite">{{ exerciseCount }}</span>
      </div>
      <p v-if="bannerMeta" class="muted banner-meta">{{ bannerMeta }}</p>
    </div>

    <template v-for="group in grouped" :key="group.category">
      <div
        v-if="showCategoryHeadings"
        class="cat-heading"
        :style="{ '--cat': CATEGORY_COLOR[group.category] }"
      >
        {{ CATEGORY_LABEL[group.category] }}
      </div>
      <div class="stack" :class="{ 'stack-flush': !showCategoryHeadings }">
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
              <template v-if="ex.weightMode === 'bodyweight'">Bodyweight</template>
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
    <p v-if="!grouped.length" class="muted">No exercises match these filters.</p>

    <ExerciseGuideSheet
      :exercise="openSheet.exercise"
      :guide="openSheet.guide"
      @close="openId = null"
    />
  </div>
</template>

<style scoped>
.library-page {
  padding-bottom: 100px;
}
.title-row {
  align-items: center;
  gap: 12px;
}
.page-title {
  margin-bottom: 0;
}
.search-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--touch);
  height: var(--touch);
  min-width: var(--touch);
  min-height: var(--touch);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
}
.search-toggle.active {
  color: var(--accent);
}
.search-panel {
  margin-top: 8px;
}
.filter-label {
  margin: 12px 0 4px;
}
.filter-modes {
  display: flex;
  gap: 0;
  border: 1px solid var(--rule);
}
.mode-btn {
  flex: 1;
  min-width: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.mode-btn.selected {
  background: var(--panel);
  color: var(--text);
  font-weight: 600;
}
.cat-filters {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.cat-filters::-webkit-scrollbar {
  display: none;
}
.cat-chip {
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
.cat-chip:hover {
  color: var(--text);
}
.cat-chip.selected {
  color: var(--text);
}
.cat-chip.selected::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 0;
  height: 2px;
  background: var(--cat, var(--accent));
}
.cat-chip-dot {
  width: 7px;
  height: 7px;
  flex-shrink: 0;
  background: var(--cat, var(--muted));
}
.cat-chip-dot.all {
  background: linear-gradient(
    135deg,
    var(--cat-strength) 0%,
    var(--cat-core) 35%,
    var(--cat-mobility) 70%,
    var(--cat-cardio) 100%
  );
}
.cat-chip-label {
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}
.cat-chip.selected .cat-chip-label {
  font-weight: 600;
  color: var(--cat, var(--accent));
}
.programme-banner {
  margin: 12px 0 4px;
  padding: 10px 0;
  border-top: 1px solid var(--rule);
  border-bottom: 1px solid var(--rule);
}
.banner-meta {
  margin: 0;
}
.stack-flush {
  margin-top: 10px;
}
.programme-banner-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-family: var(--font-display);
  font-weight: 300;
  font-size: 20px;
  letter-spacing: 0.04em;
  color: var(--prog, var(--text));
  margin-bottom: 2px;
}
.title-count {
  margin-left: auto;
  font-size: 20px;
  color: inherit;
  line-height: 1;
  flex-shrink: 0;
  letter-spacing: -1px;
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
  background: var(--toggle-on);
}
.enable-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 15px;
  height: 12px;
  background: var(--toggle-knob);
  border-radius: 31px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  transition: transform 320ms cubic-bezier(0.34, 1.4, 0.64, 1);
  will-change: transform;
}
.enable-toggle.on .enable-knob {
  transform: translateX(15px);
  background: var(--toggle-knob);
}
.enable-toggle:active .enable-knob {
  width: 17px;
}
.enable-toggle.on:active .enable-knob {
  transform: translateX(13px);
}
@media (prefers-reduced-motion: reduce) {
  .enable-toggle,
  .enable-knob {
    transition: none;
  }
}
</style>

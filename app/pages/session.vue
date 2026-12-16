<script setup lang="ts">
import type { BlockType } from '../../shared/types'

const buff = useBuffStore()
const guideExercise = ref<string | null>(null)
const pickerOpen = ref(false)
const selectedIds = ref<string[]>([])
const blockType = ref<BlockType>('straight')
const restLeft = ref(0)
let restTimer: ReturnType<typeof setInterval> | null = null

const session = computed(() => buff.activeSession)
const strengthExercises = computed(() =>
  buff.exercises.filter((e) => e.enabled && e.slotId && (e.movement === 'lift' || e.movement === 'core' || e.movement === 'balance')),
)

onMounted(async () => {
  if (!buff.activeSession) await buff.startSession()
})

onBeforeUnmount(() => {
  if (restTimer) clearInterval(restTimer)
})

function openPicker(type: BlockType) {
  blockType.value = type
  selectedIds.value = []
  pickerOpen.value = true
}

function toggleSelect(id: string) {
  if (selectedIds.value.includes(id)) {
    selectedIds.value = selectedIds.value.filter((x) => x !== id)
  } else {
    selectedIds.value = [...selectedIds.value, id]
  }
}

async function confirmBlock() {
  if (!selectedIds.value.length) return
  let type = blockType.value
  const n = selectedIds.value.length
  if (type === 'straight' && n > 1) type = n === 2 ? 'superset' : n === 3 ? 'triset' : 'giant'
  await buff.addBlock(type, [...selectedIds.value])
  pickerOpen.value = false
}

async function onLog(blockId: string, exerciseId: string, roundIndex: number, payload: { reps: number | null; weightKg: number | null; durationSeconds: number | null; warmup: boolean }) {
  await buff.logSet({
    blockId,
    exerciseId,
    roundIndex,
    ...payload,
  })
  const secs = buff.settings?.restTimerDefaultSeconds ?? 0
  if (secs > 0 && !payload.warmup) startRest(secs)
}

function startRest(seconds: number) {
  if (restTimer) clearInterval(restTimer)
  restLeft.value = seconds
  restTimer = setInterval(() => {
    restLeft.value -= 1
    if (restLeft.value <= 0 && restTimer) {
      clearInterval(restTimer)
      restTimer = null
    }
  }, 1000)
}

function skipRest() {
  if (restTimer) clearInterval(restTimer)
  restLeft.value = 0
}

const openGuide = computed(() => {
  if (!guideExercise.value) return { exercise: null, guide: null }
  const exercise = buff.exerciseMap[guideExercise.value] ?? null
  const guide = exercise ? buff.guideMap[exercise.guideId] ?? null : null
  return { exercise, guide }
})

const recentLogs = computed(() => {
  if (!session.value) return []
  return buff.sessionSets(session.value.id).slice(-8).reverse()
})
</script>

<template>
  <div>
    <div class="row between">
      <h1 class="page-title" style="margin:0">Session</h1>
      <div class="row">
        <button v-if="session?.status === 'active'" type="button" @click="buff.pauseSession()">Pause</button>
        <button v-else-if="session?.status === 'paused'" type="button" class="accent" @click="buff.resumeSession()">Resume</button>
        <button type="button" class="danger" :disabled="!session" @click="buff.finishSession()">Finish</button>
      </div>
    </div>
    <p class="muted">{{ session?.status ?? 'none' }} · state survives reload</p>

    <div v-if="restLeft > 0" class="panel row between rest-banner" style="margin-bottom:10px">
      <div>
        <div class="label">Rest</div>
        <div class="rest-clock">
          <DotMatrixClock :value="`${Math.floor(restLeft / 60)}:${restLeft % 60}`" />
        </div>
      </div>
      <button type="button" @click="skipRest">Skip</button>
    </div>

    <div class="section-title">Add block</div>
    <div class="row" style="flex-wrap:wrap">
      <button type="button" @click="openPicker('straight')">Straight</button>
      <button type="button" @click="openPicker('superset')">Superset</button>
      <button type="button" @click="openPicker('triset')">Triset</button>
      <button type="button" @click="openPicker('circuit')">Circuit</button>
      <button type="button" :disabled="!buff.undoStack.length" @click="buff.undoLastSet()">Undo</button>
    </div>

    <div class="section-title">Blocks</div>
    <div v-if="!session?.blocks.length" class="muted">Add exercises to begin logging.</div>
    <div class="stack">
      <div v-for="block in session?.blocks ?? []" :key="block.id" class="panel stack">
        <div class="row between">
          <span class="label">{{ block.type }} · {{ block.exerciseIds.length }} moves</span>
          <div class="row">
            <button type="button" aria-label="Fewer rounds" @click="buff.updateBlockRounds(block.id, block.plannedRounds - 1)">−</button>
            <span class="display">{{ block.plannedRounds }}</span>
            <button type="button" aria-label="More rounds" @click="buff.updateBlockRounds(block.id, block.plannedRounds + 1)">+</button>
            <button type="button" class="danger" aria-label="Remove block" @click="buff.removeBlock(block.id)">×</button>
          </div>
        </div>
        <template v-for="round in block.plannedRounds" :key="`${block.id}-${round}`">
          <div class="label">Round {{ round }}</div>
          <template v-for="eid in block.exerciseIds" :key="`${block.id}-${round}-${eid}`">
            <SetRow
              v-if="buff.exerciseMap[eid]"
              :exercise="buff.exerciseMap[eid]"
              :completed="buff.lightsForExercise(eid).completed"
              :target="buff.lightsForExercise(eid).target"
              :round-index="round - 1"
              @guide="guideExercise = eid"
              @log="(p) => onLog(block.id, eid, round - 1, p)"
            />
          </template>
        </template>
      </div>
    </div>

    <div class="section-title">Logged</div>
    <div class="stack">
      <div v-for="log in recentLogs" :key="log.id" class="list-btn" style="cursor:default">
        <span>
          {{ buff.exerciseMap[log.exerciseId]?.name }}
          <span class="muted">{{ log.warmup ? ' · wu' : '' }}</span>
        </span>
        <span class="display">
          <template v-if="log.durationSeconds">{{ log.durationSeconds }}s</template>
          <template v-else>{{ log.reps }} × {{ log.weightKg ?? 'Bodyweight' }}</template>
        </span>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="pickerOpen" class="sheet-backdrop" @click="pickerOpen = false" />
      <aside v-if="pickerOpen" class="sheet" role="dialog" aria-modal="true" aria-label="Pick exercises">
        <div class="row between">
          <h2 class="page-title" style="font-size:20px;margin:0">Pick exercises</h2>
          <button type="button" class="ghost" @click="pickerOpen = false">Close</button>
        </div>
        <div class="stack" style="margin-top:12px;max-height:50dvh;overflow:auto">
          <button
            v-for="ex in strengthExercises"
            :key="ex.id"
            type="button"
            class="list-btn"
            :class="{ selected: selectedIds.includes(ex.id) }"
            @click="toggleSelect(ex.id)"
          >
            <span>{{ ex.name }}</span>
            <DotMatrixIcon v-if="selectedIds.includes(ex.id)" name="check" active :size="16" />
          </button>
        </div>
        <button type="button" class="accent" style="width:100%;margin-top:12px" :disabled="!selectedIds.length" @click="confirmBlock">
          Add block
        </button>
      </aside>
    </Teleport>

    <ExerciseGuideSheet
      :exercise="openGuide.exercise"
      :guide="openGuide.guide"
      @close="guideExercise = null"
    />
  </div>
</template>

<style scoped>
.selected {
  border-color: var(--accent);
}
.rest-clock {
  color: var(--rest, var(--accent));
  margin-top: 4px;
}
.rest-banner {
  align-items: center;
}
</style>

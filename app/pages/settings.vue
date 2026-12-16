<script setup lang="ts">
import { toLocalDateKey } from '../../shared/dates'
import type { BackupPayload } from '../../shared/types'

const buff = useBuffStore()
const message = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

async function exportData() {
  const payload = await buff.exportBackup()
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `buff-backup-${toLocalDateKey()}.json`
  a.click()
  URL.revokeObjectURL(url)
  message.value = 'Backup downloaded.'
}

async function onImportFile(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const ok = window.confirm('Replace all local BUFF data with this backup?')
  if (!ok) {
    input.value = ''
    return
  }
  try {
    const text = await file.text()
    const payload = JSON.parse(text) as BackupPayload
    await buff.importBackup(payload)
    message.value = 'Backup restored.'
  } catch (e) {
    message.value = e instanceof Error ? e.message : 'Import failed'
  } finally {
    input.value = ''
  }
}

async function saveUnits(units: 'kg' | 'lb') {
  await buff.updateSettings({ units })
}

async function saveRest(seconds: number) {
  await buff.updateSettings({ restTimerDefaultSeconds: seconds })
}
</script>

<template>
  <div>
    <h1 class="page-title">Settings</h1>

    <div class="section-title">Units</div>
    <div class="row">
      <button type="button" :class="{ accent: buff.settings?.units === 'kg' }" @click="saveUnits('kg')">kg</button>
      <button type="button" :class="{ accent: buff.settings?.units === 'lb' }" @click="saveUnits('lb')">lb</button>
    </div>
    <p class="muted">Weights are stored in kg; lb is a display preference for later polish.</p>

    <div class="section-title">Rest timer default</div>
    <div class="row">
      <button type="button" @click="saveRest(0)">Off</button>
      <button type="button" @click="saveRest(60)">60s</button>
      <button type="button" @click="saveRest(90)">90s</button>
      <button type="button" @click="saveRest(120)">120s</button>
    </div>
    <p class="muted">Current: {{ buff.settings?.restTimerDefaultSeconds ?? 90 }}s (optional, never mandatory)</p>

    <div class="section-title">Targets preset</div>
    <div class="row">
      <button type="button" @click="buff.completeOnboarding('reduced')">Apply reduced</button>
      <button type="button" @click="buff.completeOnboarding('full')">Apply full</button>
    </div>

    <div class="section-title">Backup / restore</div>
    <p class="muted">
      Browser storage can be cleared by the OS or browser. Export regularly.
      Persistent storage is requested when available but not guaranteed.
    </p>
    <div class="stack">
      <button type="button" class="accent" @click="exportData">Export JSON</button>
      <button type="button" @click="fileInput?.click()">Import JSON</button>
      <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="onImportFile">
    </div>
    <p v-if="message" class="accent-text">{{ message }}</p>

    <div class="section-title">References</div>
    <ul class="refs">
      <li><a href="https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/" target="_blank" rel="noopener">NHS activity guidelines</a></li>
      <li><a href="https://www.nhs.uk/conditions/back-pain/" target="_blank" rel="noopener">NHS back pain</a></li>
      <li><a href="https://www.nice.org.uk/guidance/ng59/chapter/recommendations" target="_blank" rel="noopener">NICE NG59</a></li>
    </ul>
  </div>
</template>

<style scoped>
.refs {
  padding-left: 18px;
  margin: 0;
}
.refs li {
  margin-bottom: 8px;
}
</style>

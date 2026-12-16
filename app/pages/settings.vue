<script setup lang="ts">
import { toLocalDateKey } from '../../shared/dates'
import type { BackupPayload } from '../../shared/types'

const buff = useBuffStore()
const message = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const lightMode = computed(() => buff.settings?.theme === 'light')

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

async function toggleLightMode() {
  const next = lightMode.value ? 'dark' : 'light'
  await buff.updateSettings({ theme: next })
}

const autoRotate = computed(() => !!buff.settings?.programmeAutoRotate)
const extendedLibrary = computed(() => !!buff.settings?.extendedLibrary)

async function toggleAutoRotate() {
  await buff.updateSettings({ programmeAutoRotate: !autoRotate.value })
}

async function toggleExtendedLibrary() {
  await buff.updateSettings({ extendedLibrary: !extendedLibrary.value })
}

async function resetAllOverrides() {
  const ok = window.confirm('Clear all individual exercise on/off overrides? Tier defaults will apply again.')
  if (!ok) return
  for (const ex of buff.exercises) {
    if (ex.enabledOverride != null) await buff.resetExerciseOverride(ex.id)
  }
}
</script>

<template>
  <div>
    <h1 class="page-title">Settings</h1>

    <div class="section-title">Appearance</div>
    <button
      type="button"
      class="theme-card"
      role="switch"
      :aria-checked="lightMode"
      :class="{ on: lightMode }"
      aria-label="Light mode"
      @click="toggleLightMode"
    >
      <div class="label">Light mode</div>
      <span class="theme-card-state muted">{{ lightMode ? 'On' : 'Off' }}</span>
      <span class="enable-toggle" :class="{ on: lightMode }" aria-hidden="true">
        <span class="enable-knob" />
      </span>
    </button>

    <div class="section-title">Units</div>
    <div class="row">
      <button type="button" :class="{ accent: buff.settings?.units === 'kg' }" @click="saveUnits('kg')">kg</button>
      <button type="button" :class="{ accent: buff.settings?.units === 'lb' }" @click="saveUnits('lb')">lb</button>
    </div>
    <p class="muted">Weights are stored in kg; lb is a display preference for later polish.</p>

    <div class="section-title">Extended exercise library</div>
    <button
      type="button"
      class="theme-card"
      role="switch"
      :aria-checked="extendedLibrary"
      :class="{ on: extendedLibrary }"
      aria-label="Extended exercise library"
      @click="toggleExtendedLibrary"
    >
      <div class="label">Extended library</div>
      <span class="theme-card-state muted">{{ extendedLibrary ? 'On' : 'Off' }}</span>
      <span class="enable-toggle" :class="{ on: extendedLibrary }" aria-hidden="true">
        <span class="enable-knob" />
      </span>
    </button>
    <p class="muted">
      Off by default. When on, EXT exercises become available unless you turned one off individually. Adds variety, not volume.
    </p>
    <button type="button" class="ghost" style="width:100%;margin-top:8px" @click="resetAllOverrides">
      Reset exercise overrides
    </button>

    <div class="section-title">Programme rotation</div>
    <button
      type="button"
      class="theme-card"
      role="switch"
      :aria-checked="autoRotate"
      :class="{ on: autoRotate }"
      aria-label="Auto-rotate programmes each week"
      @click="toggleAutoRotate"
    >
      <div class="label">Auto-rotate weeks</div>
      <span class="theme-card-state muted">{{ autoRotate ? 'On' : 'Off' }}</span>
      <span class="enable-toggle" :class="{ on: autoRotate }" aria-hidden="true">
        <span class="enable-knob" />
      </span>
    </button>
    <p class="muted">
      When on, each new calendar week advances BASE → RANGE → LOAD → FLOW. Manual selection still works. Weights never auto-increase.
    </p>

    <div class="section-title">Rest timer default</div>
    <div class="row">
      <button type="button" @click="saveRest(0)">Off</button>
      <button type="button" @click="saveRest(60)">60s</button>
      <button type="button" @click="saveRest(90)">90s</button>
      <button type="button" @click="saveRest(120)">120s</button>
    </div>
    <p class="muted">Current: {{ buff.settings?.restTimerDefaultSeconds ?? 90 }}s (optional, never mandatory)</p>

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
.theme-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  width: 50%;
  aspect-ratio: 1;
  margin-bottom: 4px;
  padding: 14px;
  border: 0;
  border-radius: 16px;
  background: var(--panel);
  color: var(--text);
  text-align: left;
  min-width: 0;
  min-height: 0;
}
.theme-card-state {
  margin-top: auto;
  font-size: 12px;
}
.enable-toggle {
  position: relative;
  display: block;
  width: 34px;
  height: 16px;
  flex-shrink: 0;
  border-radius: 32px;
  background: var(--panel-2);
  transition: background-color 280ms cubic-bezier(0.4, 0, 0.2, 1);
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
}
@media (prefers-reduced-motion: reduce) {
  .enable-toggle,
  .enable-knob {
    transition: none;
  }
}
.refs {
  padding-left: 18px;
  margin: 0;
}
.refs li {
  margin-bottom: 8px;
}
</style>

<script setup lang="ts">
import { toLocalDateKey } from '../../shared/dates'
import { getDb } from '../../shared/db'
import type { BackupPayload } from '../../shared/types'

const buff = useBuffStore()
const message = ref('')
const moreOpen = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const lightMode = computed(() => buff.settings?.theme === 'light')

const cloudEmail = ref<string | null>(null)
const cloudStatus = ref<string>('offline')
const cloudBusy = ref(false)

if (import.meta.client) {
  const db = getDb()
  const subUser = db.cloud.currentUser.subscribe((u) => {
    cloudEmail.value = u.isLoggedIn ? (u.email ?? u.userId ?? 'Signed in') : null
  })
  const subSync = db.cloud.syncState.subscribe((s) => {
    cloudStatus.value = s.phase || s.status || 'offline'
  })
  onBeforeUnmount(() => {
    subUser.unsubscribe()
    subSync.unsubscribe()
  })
}

async function cloudSignIn() {
  cloudBusy.value = true
  message.value = ''
  try {
    await getDb().cloud.login()
  } catch (e) {
    message.value = e instanceof Error ? e.message : 'Sign-in cancelled'
  } finally {
    cloudBusy.value = false
  }
}

async function cloudSyncNow() {
  cloudBusy.value = true
  message.value = ''
  try {
    await getDb().cloud.sync()
    await buff.init()
    message.value = 'Synced.'
  } catch (e) {
    message.value = e instanceof Error ? e.message : 'Sync failed'
  } finally {
    cloudBusy.value = false
  }
}

async function cloudSignOut() {
  cloudBusy.value = true
  try {
    await getDb().cloud.logout()
    message.value = 'Signed out.'
  } finally {
    cloudBusy.value = false
  }
}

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

const units = computed(() => buff.settings?.units ?? 'kg')

async function toggleUnits() {
  await buff.updateSettings({ units: units.value === 'kg' ? 'lb' : 'kg' })
}

const restOptions = [0, 60, 90, 120] as const
const restSeconds = computed(() => buff.settings?.restTimerDefaultSeconds ?? 90)

function formatRest(seconds: number) {
  if (seconds <= 0) return 'Off'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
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

    <div class="settings-grid">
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
        <span class="enable-toggle" :class="{ on: lightMode }" aria-hidden="true">
          <span class="enable-knob" />
        </span>
      </button>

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
        <span class="enable-toggle" :class="{ on: extendedLibrary }" aria-hidden="true">
          <span class="enable-knob" />
        </span>
      </button>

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
        <span class="enable-toggle" :class="{ on: autoRotate }" aria-hidden="true">
          <span class="enable-knob" />
        </span>
      </button>

      <button
        type="button"
        class="theme-card units-card"
        aria-label="Weight units"
        @click="toggleUnits"
      >
        <div class="label">Weight</div>
        <span class="theme-card-state units-pair" aria-hidden="true">
          <span class="units-value" :class="{ inactive: units !== 'kg' }">kg</span>
          <span class="units-value" :class="{ inactive: units !== 'lb' }">lb</span>
        </span>
      </button>

      <div class="theme-card rest-card" role="group" aria-label="Rest timer">
        <div class="label">Rest timer</div>
        <div class="rest-display" aria-live="polite">{{ formatRest(restSeconds) }}</div>
        <div class="rest-options">
          <button
            v-for="opt in restOptions"
            :key="opt"
            type="button"
            class="rest-opt"
            :class="{ active: restSeconds === opt }"
            :aria-pressed="restSeconds === opt"
            @click="saveRest(opt)"
          >
            {{ opt === 0 ? 'Off' : opt }}
          </button>
        </div>
      </div>

      <div class="theme-card cloud-card" role="group" aria-label="Cloud sync">
        <div class="row between">
          <div class="label">Cloud sync</div>
          <span class="muted cloud-status">{{ cloudEmail ? cloudStatus : 'Not signed in' }}</span>
        </div>
        <div v-if="cloudEmail" class="cloud-email">{{ cloudEmail }}</div>
        <div class="row cloud-actions">
          <button
            v-if="!cloudEmail"
            type="button"
            class="accent"
            :disabled="cloudBusy"
            @click="cloudSignIn"
          >
            Sign in to sync
          </button>
          <template v-else>
            <button type="button" :disabled="cloudBusy" @click="cloudSyncNow">Sync now</button>
            <button type="button" class="ghost" :disabled="cloudBusy" @click="cloudSignOut">Sign out</button>
          </template>
        </div>
      </div>
    </div>

    <button
      type="button"
      class="ghost more-toggle"
      :aria-expanded="moreOpen"
      @click="moreOpen = !moreOpen"
    >
      {{ moreOpen ? 'Less settings' : 'More settings' }}
    </button>

    <div v-if="moreOpen" class="more-panel stack">
      <button type="button" class="ghost" @click="resetAllOverrides">
        Reset exercise overrides
      </button>
      <button type="button" class="accent" @click="exportData">Export JSON</button>
      <button type="button" @click="fileInput?.click()">Import JSON</button>
      <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="onImportFile">
      <p v-if="message" class="accent-text">{{ message }}</p>
      <ul class="refs">
        <li><a href="https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/" target="_blank" rel="noopener">NHS activity guidelines</a></li>
        <li><a href="https://www.nhs.uk/conditions/back-pain/" target="_blank" rel="noopener">NHS back pain</a></li>
        <li><a href="https://www.nice.org.uk/guidance/ng59/chapter/recommendations" target="_blank" rel="noopener">NICE NG59</a></li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.page-title {
  margin-bottom: 20px;
}
.settings-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 10px;
}
.theme-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  aspect-ratio: 1;
  margin: 0;
  padding: 14px;
  border: 0;
  border-radius: var(--radius-lg);
  background: var(--panel);
  color: var(--text);
  text-align: left;
  min-width: 0;
  min-height: 0;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}
.theme-card:active {
  background: var(--panel);
}
.theme-card .enable-toggle {
  margin-top: auto;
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
.units-pair {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.units-value {
  font-family: var(--font-display);
  font-weight: 300;
  font-size: 28px;
  letter-spacing: 0.04em;
  color: var(--text);
  text-transform: uppercase;
}
.units-value.inactive {
  opacity: 0.28;
}
.rest-card {
  grid-column: 1 / -1;
  aspect-ratio: auto;
  min-height: 0;
  gap: 12px;
}
.rest-display {
  margin-top: auto;
  font-family: var(--font-display);
  font-weight: 300;
  font-size: 40px;
  letter-spacing: 0.04em;
  line-height: 1;
  color: var(--rest);
}
.rest-options {
  display: flex;
  gap: 4px;
  width: 100%;
  padding: 3px;
  border-radius: var(--radius);
  background: var(--panel-2);
}
.rest-opt {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 8px 4px;
  border: 0;
  border-radius: calc(var(--radius) - 4px);
  background: transparent;
  color: var(--muted);
  font-family: var(--font-ui);
  font-size: 12px;
  letter-spacing: 0.04em;
  transition: background-color 200ms ease, color 200ms ease;
}
.rest-opt.active {
  background: var(--panel);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
}
:global(html[data-theme='light']) .rest-opt.active {
  background: var(--bg);
}
.cloud-card {
  grid-column: 1 / -1;
  min-height: auto;
  align-items: stretch;
  gap: 10px;
}
.cloud-status {
  font-size: 11px;
  text-transform: capitalize;
}
.cloud-email {
  font-size: 13px;
  color: var(--text);
  word-break: break-all;
}
.cloud-actions {
  gap: 8px;
}
.cloud-actions button {
  flex: 1;
}
@media (prefers-reduced-motion: reduce) {
  .rest-opt {
    transition: none;
  }
}
.more-toggle {
  width: 100%;
  margin-top: 4px;
}
.more-panel {
  margin-top: 10px;
  gap: 8px;
}
.refs {
  padding-left: 18px;
  margin: 8px 0 0;
}
.refs li {
  margin-bottom: 8px;
}
</style>

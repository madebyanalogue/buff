<script setup lang="ts">
const buff = useBuffStore()
const { $pwa } = useNuxtApp()

const showUpdate = computed(() => !!( $pwa?.needRefresh ))
const showInstall = computed(() => !!( $pwa?.showInstallPrompt ) && !showUpdate.value)

function later() {
  // keep SW waiting while session is active
}

async function update() {
  if (buff.activeSession?.status === 'active') {
    const ok = window.confirm('A session is active. Update now? Logging will pause briefly.')
    if (!ok) return
  }
  try {
    await $pwa?.updateServiceWorker()
  } catch (err) {
    console.warn('[buff] PWA update failed', err)
  }
}

async function install() {
  try {
    await $pwa?.install()
  } catch (err) {
    console.warn('[buff] PWA install failed', err)
  }
}

function dismissInstall() {
  $pwa?.cancelInstall?.()
}
</script>

<template>
  <div v-if="showUpdate" class="pwa-banner" role="status">
    <span>Update ready</span>
    <div class="row">
      <button type="button" class="ghost" @click="later">Later</button>
      <button type="button" class="accent" @click="update">Update</button>
    </div>
  </div>
  <div v-else-if="showInstall" class="pwa-banner" role="status">
    <span>Install Buff</span>
    <div class="row">
      <button type="button" class="ghost" @click="dismissInstall">Not now</button>
      <button type="button" class="accent" @click="install">Install</button>
    </div>
  </div>
</template>

<style scoped>
.pwa-banner {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: var(--panel-2);
  border: 1px solid var(--rule);
  border-radius: var(--radius-lg);
  padding: 8px 10px;
  margin-bottom: 8px;
}
</style>

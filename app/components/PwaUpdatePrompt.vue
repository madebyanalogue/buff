<script setup lang="ts">
const buff = useBuffStore()
const { $pwa } = useNuxtApp()

const show = computed(() => !!( $pwa?.needRefresh ))

function later() {
  // keep SW waiting while session is active
}

async function update() {
  if (buff.activeSession?.status === 'active') {
    const ok = window.confirm('A session is active. Update now? Logging will pause briefly.')
    if (!ok) return
  }
  await $pwa?.updateServiceWorker()
}
</script>

<template>
  <div v-if="show" class="pwa-banner" role="status">
    <span>Update ready</span>
    <div class="row">
      <button type="button" class="ghost" @click="later">Later</button>
      <button type="button" class="accent" @click="update">Update</button>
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
  padding: 8px 10px;
  margin-bottom: 8px;
}
</style>

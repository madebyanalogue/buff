<script setup lang="ts">
const buff = useBuffStore()

onMounted(() => {
  buff.init()
})
</script>

<template>
  <div class="app-shell">
    <PwaUpdatePrompt />
    <header class="top">
      <div class="brand">Buff</div>
      <NuxtLink to="/settings" class="settings-link label" aria-label="Settings">Settings</NuxtLink>
    </header>
    <main v-if="buff.ready">
      <slot />
    </main>
    <main v-else class="muted">Loading…</main>
    <BottomNav />
  </div>
</template>

<style scoped>
.top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 8px 0 4px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 8px;
}
.brand {
  font-family: var(--font-brand);
  font-weight: 400;
  font-size: 36px;
  line-height: 1;
  letter-spacing: 0.02em;
  color: var(--accent);
}
.settings-link {
  color: var(--muted);
}
</style>

<script setup lang="ts">
import { applyTheme } from '../../shared/types'

const buff = useBuffStore()
const theme = computed(() => buff.settings?.theme ?? 'dark')

useHead(() => ({
  htmlAttrs: {
    'data-theme': theme.value,
  },
  meta: [
    { name: 'theme-color', content: theme.value === 'light' ? '#f2f3ee' : '#101110' },
  ],
}))

watch(theme, (next) => {
  applyTheme(next)
}, { immediate: true })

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

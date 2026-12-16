<script setup lang="ts">
const route = useRoute()

const items = [
  { to: '/', name: 'today' as const, label: 'Today' },
  { to: '/week', name: 'week' as const, label: 'Week' },
  { to: '/library', name: 'library' as const, label: 'Library' },
  { to: '/programmes', name: 'programmes' as const, label: 'Programmes' },
  { to: '/history', name: 'history' as const, label: 'History' },
]

function isActive(to: string) {
  if (to === '/') return route.path === '/'
  return route.path.startsWith(to)
}
</script>

<template>
  <nav class="bottom-nav" aria-label="Primary">
    <NuxtLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      class="nav-item"
      :class="{ active: isActive(item.to) }"
      :aria-current="isActive(item.to) ? 'page' : undefined"
    >
      <DotMatrixIcon :name="item.name" :active="isActive(item.to)" :label="item.label" :size="20" />
      <span>{{ item.label }}</span>
    </NuxtLink>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: fixed;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  width: min(100%, var(--shell));
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  background: var(--panel);
  border-top: 1px solid var(--rule);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  z-index: 30;
}
.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 56px;
  color: var(--muted);
  text-decoration: none;
  font-size: 9px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.nav-item.active {
  color: var(--accent);
}
</style>

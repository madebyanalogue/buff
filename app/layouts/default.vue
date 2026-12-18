<script setup lang="ts">
import { applyTheme } from '../../shared/types'
import { configureDexieCloud, getDb } from '../../shared/db'
import { inkForColor } from '../composables/useProgrammeInk'

const buff = useBuffStore()
const route = useRoute()
const runtimeConfig = useRuntimeConfig()
if (import.meta.client && runtimeConfig.public.dexieCloudUrl) {
  configureDexieCloud(String(runtimeConfig.public.dexieCloudUrl))
}

const WELCOME_KEY = 'buff:welcomeDismissed'
const cloudSignedIn = ref(false)
const welcomeDismissed = ref(
  import.meta.client ? localStorage.getItem(WELCOME_KEY) === '1' : true,
)
const showWelcome = computed(() => !cloudSignedIn.value && !welcomeDismissed.value)

if (import.meta.client) {
  const sub = getDb().cloud.currentUser.subscribe((u) => {
    cloudSignedIn.value = !!u.isLoggedIn
    if (u.isLoggedIn) {
      welcomeDismissed.value = true
      localStorage.setItem(WELCOME_KEY, '1')
    }
  })
  onBeforeUnmount(() => sub.unsubscribe())
}

function dismissWelcome() {
  welcomeDismissed.value = true
  if (import.meta.client) localStorage.setItem(WELCOME_KEY, '1')
}
const theme = computed(() => buff.settings?.theme ?? 'dark')
const showDetails = computed(() => !!buff.settings?.showDetails)
const isSettings = computed(() => route.path.startsWith('/settings'))
const accentColor = computed(() => buff.activeProgramme?.color ?? '#2b6cff')
const accentInk = computed(() => inkForColor(accentColor.value))

useHead(() => ({
  htmlAttrs: {
    'data-theme': theme.value,
  },
  meta: [
    { name: 'theme-color', content: theme.value === 'light' ? '#ffffff' : '#101110' },
  ],
}))

watch(theme, (next) => {
  applyTheme(next)
}, { immediate: true })

watch([accentColor, accentInk], ([color, ink]) => {
  if (!import.meta.client) return
  document.documentElement.style.setProperty('--accent', color)
  document.documentElement.style.setProperty('--accent-ink', ink)
}, { immediate: true })

// Call on setup (SPA) and again after HMR if ready was reset.
if (import.meta.client) {
  buff.init()
}
onMounted(() => {
  if (!buff.ready) buff.init()
})
watch(
  () => buff.ready,
  (ready) => {
    if (!ready) buff.init()
  },
)

async function toggleDetails() {
  await buff.updateSettings({ showDetails: !showDetails.value })
}
</script>

<template>
  <div class="app-shell" :style="{ '--accent': accentColor, '--accent-ink': accentInk }">
    <WelcomeScreen v-if="showWelcome" @continue-offline="dismissWelcome" />
    <template v-else>
      <header class="top">
      <div class="brand">Buff</div>
      <div class="top-actions">
        <button
          type="button"
          class="header-icon"
          :class="{ on: showDetails }"
          role="switch"
          :aria-checked="showDetails"
          aria-label="Show exercise details"
          @click="toggleDetails"
        >
          <DotMatrixIcon
            :name="showDetails ? 'infoOn' : 'info'"
            :active="showDetails"
            :size="22"
            label=""
          />
        </button>
        <NuxtLink
          to="/settings"
          class="header-icon"
          :class="{ on: isSettings }"
          aria-label="Settings"
        >
          <DotMatrixIcon name="settings" :active="isSettings" :size="22" label="" />
        </NuxtLink>
      </div>
    </header>
    <PwaUpdatePrompt />
    <main v-if="buff.ready" class="main">
      <slot />
    </main>
    <main v-else class="main muted">Loading…</main>
      <BottomNav />
    </template>
    <CloudLoginDialog />
  </div>
</template>

<style scoped>
.top {
  position: fixed;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: min(100%, var(--shell));
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding:
    calc(8px + env(safe-area-inset-top, 0px))
    12px
    8px;
  border-bottom: 1px solid var(--rule);
  background: color-mix(in srgb, var(--bg) 92%, transparent);
  backdrop-filter: blur(10px);
}
.brand {
  font-family: var(--font-brand);
  font-weight: 400;
  font-size: 36px;
  line-height: 1;
  letter-spacing: 0.02em;
  color: var(--accent);
}
.top-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  margin-right: -4px;
}
.header-icon {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  text-decoration: none;
}
.header-icon.on {
  color: var(--accent);
}
.main {
  padding-top: 8px;
}
</style>

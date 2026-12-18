<script setup lang="ts">
import { getDb } from '../../shared/db'

const emit = defineEmits<{
  continueOffline: []
}>()

const busy = ref(false)
const error = ref('')

async function signIn() {
  busy.value = true
  error.value = ''
  try {
    await getDb().cloud.login()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Sign-in cancelled'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="welcome">
    <div class="welcome-inner">
      <div class="welcome-brand">Buff</div>
      <h1 class="display welcome-title">Train, track, sync.</h1>
      <p class="muted welcome-copy">
        Sign in with your email to back up your workouts and sync across devices, or continue locally on this device.
      </p>

      <p v-if="error" class="welcome-error">{{ error }}</p>

      <div class="stack welcome-actions">
        <button
          type="button"
          class="accent"
          :disabled="busy"
          @click="signIn"
        >
          Sign in / Sign up
        </button>
        <button
          type="button"
          class="ghost"
          :disabled="busy"
          @click="emit('continueOffline')"
        >
          Continue without account
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.welcome {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 20px;
  background: var(--bg);
}
.welcome-inner {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.welcome-brand {
  font-family: var(--font-brand);
  font-size: 52px;
  line-height: 1;
  color: var(--brand-accent, var(--accent));
}
.welcome-title {
  margin: 0;
  font-size: 28px;
  line-height: 1.1;
  color: var(--text);
}
.welcome-copy {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
}
.welcome-error {
  margin: 0;
  font-size: 12px;
  color: var(--danger);
}
.welcome-actions {
  margin-top: 10px;
  gap: 8px;
}
.welcome-actions button {
  width: 100%;
}
</style>

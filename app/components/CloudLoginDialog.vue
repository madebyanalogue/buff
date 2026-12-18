<script setup lang="ts">
import type { DXCUserInteraction } from 'dexie-cloud-addon'
import { getDb } from '../../shared/db'

const ui = ref<DXCUserInteraction | null>(null)
const params = reactive<Record<string, string>>({})

if (import.meta.client) {
  const sub = getDb().cloud.userInteraction.subscribe((next) => {
    ui.value = next ?? null
    for (const k of Object.keys(params)) delete params[k]
    if (next && 'fields' in next && next.fields) {
      for (const [k, field] of Object.entries(next.fields)) {
        params[k] = (field as { initialValue?: string })?.initialValue ?? ''
      }
    }
  })
  onBeforeUnmount(() => sub.unsubscribe())
}

function submit() {
  if (!ui.value) return
  ui.value.onSubmit({ ...params })
}

function cancel() {
  if (!ui.value) return
  ui.value.onCancel()
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="ui"
      class="cloud-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="ui.title"
      @click.self="cancel"
    >
      <form class="panel cloud-dialog" @submit.prevent="submit">
        <div class="cloud-head">
          <div class="label">Cloud sync</div>
          <h2 class="display cloud-title">{{ ui.title }}</h2>
        </div>

        <div v-if="ui.alerts?.length" class="cloud-alerts">
          <p
            v-for="(a, i) in ui.alerts"
            :key="i"
            class="cloud-alert"
            :class="a.type"
          >
            {{ a.message }}
          </p>
        </div>

        <div v-if="'fields' in ui && ui.fields" class="cloud-fields">
          <label
            v-for="(field, name) in ui.fields"
            :key="name"
            class="cloud-field"
          >
            <span v-if="field.label" class="label">{{ field.label }}</span>
            <input
              v-model="params[name]"
              :type="field.type || 'text'"
              :placeholder="field.placeholder || ''"
              :autocomplete="name === 'email' ? 'email' : name === 'otp' ? 'one-time-code' : 'off'"
              autofocus
              required
            >
          </label>
        </div>

        <div class="row cloud-actions">
          <button
            v-if="ui.cancelLabel"
            type="button"
            class="ghost"
            @click="cancel"
          >
            {{ ui.cancelLabel }}
          </button>
          <button type="submit" class="accent">
            {{ ui.submitLabel || 'Continue' }}
          </button>
        </div>
      </form>
    </div>
  </Teleport>
</template>

<style scoped>
.cloud-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: var(--backdrop);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.cloud-dialog {
  width: 100%;
  max-width: 380px;
  padding: 22px;
  background: var(--bg);
  border: 1px solid var(--rule);
  border-radius: var(--radius-lg);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.cloud-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cloud-title {
  margin: 0;
  font-size: 26px;
  line-height: 1.1;
  color: var(--text);
}
.cloud-alerts {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.cloud-alert {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted);
}
.cloud-alert.error {
  color: var(--danger);
}
.cloud-fields {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.cloud-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.cloud-field input {
  width: 100%;
  background: var(--panel);
  color: var(--text);
  border: 1px solid var(--rule);
  border-radius: var(--radius);
  padding: 11px 12px;
  font-family: var(--font-mono);
  font-size: 14px;
}
.cloud-field input:focus {
  outline: 2px solid var(--accent);
  outline-offset: -1px;
}
.cloud-actions {
  gap: 8px;
  margin-top: 4px;
}
.cloud-actions button {
  flex: 1;
}
</style>

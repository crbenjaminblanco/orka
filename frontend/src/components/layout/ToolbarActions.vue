<template>
  <div class="toolbar-actions" :class="{ 'toolbar-actions--desktop': variant === 'desktop' }">
    <button
      type="button"
      class="toolbar-actions__settings"
      :class="{ 'toolbar-actions__settings--desktop': variant === 'desktop' }"
      :aria-label="t('settings.title')"
      :aria-expanded="settingsOpen"
      :aria-haspopup="true"
      @click="settingsOpen = true"
    >
      <ion-icon
        class="toolbar-actions__settings-icon"
        :icon="settingsOutline"
        aria-hidden="true"
      />
      <span v-if="variant === 'desktop'" class="toolbar-actions__settings-label">
        {{ t('settings.title') }}
      </span>
    </button>
    <slot />

    <AppSettingsModal
      v-model:is-open="settingsOpen"
      :sheet="variant !== 'desktop'"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonIcon } from '@ionic/vue'
import { settingsOutline } from 'ionicons/icons'
import AppSettingsModal from '@/components/layout/AppSettingsModal.vue'

defineProps({
  variant: {
    type: String,
    default: 'compact',
    validator: (v) => ['compact', 'desktop'].includes(v),
  },
  idPrefix: { type: String, default: 'toolbar' },
})

const { t } = useI18n()
const settingsOpen = ref(false)
</script>

<style scoped>
.toolbar-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding-inline: 6px 10px;
}

.toolbar-actions--desktop {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  flex-wrap: nowrap;
  min-width: 0;
  border-radius: 0;
  background: transparent;
  border: none;
  box-shadow: none;
}

.toolbar-actions__settings {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  margin: 0;
  min-width: var(--layout-control-height);
  min-height: var(--layout-control-height);
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--color-text-secondary);
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.toolbar-actions__settings--desktop {
  min-height: calc(var(--layout-control-height) - 4px);
  padding-inline: var(--space-3);
  border-color: var(--color-border-subtle);
  background: color-mix(in srgb, var(--color-bg-muted) 70%, var(--color-bg-elevated));
  box-shadow: var(--shadow-sm);
  color: var(--color-text);
}

.toolbar-actions__settings--desktop:hover {
  border-color: color-mix(in srgb, var(--color-primary) 22%, var(--color-border));
  background: var(--color-bg-elevated);
  color: var(--color-primary);
  box-shadow: var(--shadow-md);
}

.toolbar-actions__settings:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

.toolbar-actions__settings-icon {
  font-size: var(--font-size-base);
  flex-shrink: 0;
}

.toolbar-actions__settings-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  text-transform: none;
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .toolbar-actions__settings {
    transition: none;
  }
}
</style>

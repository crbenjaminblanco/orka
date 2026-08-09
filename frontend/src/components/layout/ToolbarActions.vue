<template>
  <div class="toolbar-actions" :class="{ 'toolbar-actions--desktop': variant === 'desktop' }">
    <LocaleToggle
      :show-label="variant === 'desktop'"
      :id-prefix="`${idPrefix}-locale`"
    />
    <CurrencyToggle
      :show-label="variant === 'desktop'"
      :id-prefix="`${idPrefix}-currency`"
    />
    <ThemeToggle
      :show-label="variant === 'desktop'"
      :id-prefix="`${idPrefix}-theme`"
    />
    <ion-button
      v-if="showLogout"
      fill="clear"
      class="toolbar-actions__logout"
      :class="{ 'toolbar-actions__logout--desktop': variant === 'desktop' }"
      :aria-label="t('auth.signOut')"
      @click="onLogout"
    >
      <ion-icon slot="icon-only" :icon="logOutOutline" />
      <span v-if="variant === 'desktop'" class="toolbar-actions__logout-label">
        {{ t('auth.signOut') }}
      </span>
    </ion-button>
    <slot />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { IonButton, IonIcon } from '@ionic/vue'
import { logOutOutline } from 'ionicons/icons'
import CurrencyToggle from '@/components/layout/CurrencyToggle.vue'
import LocaleToggle from '@/components/layout/LocaleToggle.vue'
import ThemeToggle from '@/components/layout/ThemeToggle.vue'
import { useAuth } from '@/composables/useAuth'
import { isAuthConfigured } from '@/config/amplify'

defineProps({
  variant: {
    type: String,
    default: 'compact',
    validator: (v) => ['compact', 'desktop'].includes(v),
  },
  idPrefix: { type: String, default: 'toolbar' },
})

const { t } = useI18n()
const router = useRouter()
const { logout } = useAuth()

const showLogout = computed(() => isAuthConfigured())

async function onLogout() {
  await logout()
  router.replace('/login')
}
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
  gap: 10px;
  padding: 0;
  flex-wrap: nowrap;
  min-width: 0;
}

.toolbar-actions--desktop :deep(ion-button.currency-toggle--labeled),
.toolbar-actions--desktop :deep(ion-button.locale-toggle--labeled),
.toolbar-actions--desktop :deep(ion-button.theme-toggle--labeled) {
  flex: 0 0 auto;
  margin: 0;
  min-width: 0;
  opacity: 1;
  visibility: visible;
}

.toolbar-actions :deep(ion-button) {
  --padding-start: 10px;
  --padding-end: 10px;
  --padding-top: 8px;
  --padding-bottom: 8px;
  margin: 0;
  min-width: var(--layout-control-height);
  min-height: var(--layout-control-height);
}

.toolbar-actions--desktop :deep(ion-button.currency-toggle--labeled),
.toolbar-actions--desktop :deep(ion-button.locale-toggle--labeled),
.toolbar-actions--desktop :deep(ion-button.theme-toggle--labeled) {
  --padding-start: 12px;
  --padding-end: 10px;
  min-width: auto;
}

.toolbar-actions :deep(ion-button::part(native)) {
  border-radius: var(--radius-sm);
}

.toolbar-actions--desktop :deep(ion-button.currency-toggle--labeled::part(native)),
.toolbar-actions--desktop :deep(ion-button.locale-toggle--labeled::part(native)),
.toolbar-actions--desktop :deep(ion-button.theme-toggle--labeled::part(native)) {
  border-radius: var(--radius-full);
  border: 1px solid var(--color-border);
  background: var(--color-bg-elevated);
  box-shadow: var(--shadow-sm);
}

.toolbar-actions__logout--desktop {
  --background: transparent;
  --padding-start: 10px;
  --padding-end: 12px;
  gap: 6px;
}

.toolbar-actions__logout-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-transform: none;
}
</style>

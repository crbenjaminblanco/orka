<template>
  <div class="toolbar-actions">
    <LocaleToggle />
    <span class="toolbar-actions__divider" aria-hidden="true" />
    <ThemeToggle />
    <ion-button
      v-if="showLogout"
      fill="clear"
      class="toolbar-actions__logout"
      :aria-label="t('auth.signOut')"
      @click="onLogout"
    >
      <ion-icon slot="icon-only" :icon="logOutOutline" />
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
import LocaleToggle from '@/components/layout/LocaleToggle.vue'
import ThemeToggle from '@/components/layout/ThemeToggle.vue'
import { useAuth } from '@/composables/useAuth'
import { isAuthConfigured } from '@/config/amplify'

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

.toolbar-actions__divider {
  flex-shrink: 0;
  width: 1px;
  height: 18px;
  margin-inline: 4px;
  background: var(--color-border);
}

.toolbar-actions :deep(ion-button) {
  --padding-start: 10px;
  --padding-end: 10px;
  --padding-top: 8px;
  --padding-bottom: 8px;
  margin: 0;
  min-width: 40px;
  min-height: 40px;
}

.toolbar-actions :deep(ion-button::part(native)) {
  border-radius: var(--radius-sm);
}
</style>

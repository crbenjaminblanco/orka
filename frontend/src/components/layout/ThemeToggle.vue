<template>
  <ion-button
    id="theme-toggle-trigger"
    fill="clear"
    class="theme-toggle"
    :aria-label="t('settings.theme')"
  >
    <ion-icon slot="icon-only" :icon="currentIcon" />
  </ion-button>

  <ion-popover trigger="theme-toggle-trigger" dismiss-on-select="true">
    <ion-list lines="none" class="theme-toggle__list">
      <ion-item
        v-for="opt in themeOptions"
        :key="opt.value"
        button
        :detail="false"
        @click="selectTheme(opt.value)"
      >
        <ion-icon slot="start" :icon="opt.icon" aria-hidden="true" />
        <ion-label>{{ t(opt.labelKey) }}</ion-label>
        <ion-icon
          v-if="theme === opt.value"
          slot="end"
          :icon="checkmarkOutline"
          color="primary"
          aria-hidden="true"
        />
      </ion-item>
    </ion-list>
  </ion-popover>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  IonButton,
  IonIcon,
  IonPopover,
  IonList,
  IonItem,
  IonLabel,
} from '@ionic/vue'
import {
  sunnyOutline,
  moonOutline,
  phonePortraitOutline,
  checkmarkOutline,
} from 'ionicons/icons'
import { useTheme } from '@/composables/useTheme'

const { t } = useI18n()
const { setTheme, getTheme } = useTheme()

const theme = ref('system')

const themeOptions = [
  { value: 'light', labelKey: 'settings.themeLight', icon: sunnyOutline },
  { value: 'dark', labelKey: 'settings.themeDark', icon: moonOutline },
  { value: 'system', labelKey: 'settings.themeSystem', icon: phonePortraitOutline },
]

const currentIcon = computed(() => {
  const match = themeOptions.find((opt) => opt.value === theme.value)
  return match?.icon ?? phonePortraitOutline
})

onMounted(() => {
  theme.value = getTheme()
})

function selectTheme(value) {
  theme.value = value
  setTheme(value)
}
</script>

<style scoped>
.theme-toggle {
  --color: var(--color-text-muted);
}

.theme-toggle ion-icon {
  font-size: 1.25rem;
}

.theme-toggle__list {
  padding: 4px 0;
  min-width: 180px;
}
</style>

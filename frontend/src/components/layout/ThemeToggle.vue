<template>
  <ion-button
    :id="triggerId"
    fill="clear"
    class="theme-toggle"
    :class="{ 'theme-toggle--labeled': showLabel }"
    :aria-label="t('settings.theme')"
  >
    <ion-icon class="theme-toggle__icon" :icon="currentIcon" aria-hidden="true" />
    <span v-if="showLabel" class="theme-toggle__label">{{ currentLabel }}</span>
    <ion-icon
      v-if="showLabel"
      class="theme-toggle__chevron"
      :icon="chevronDownOutline"
      aria-hidden="true"
    />
  </ion-button>

  <ion-popover
    class="toolbar-menu-popover"
    :trigger="triggerId"
    :show-backdrop="false"
    :arrow="false"
    dismiss-on-select="true"
    side="bottom"
    alignment="end"
    @willPresent="dismissSiblingToolbarMenus"
  >
    <ion-list lines="none" class="theme-toggle__list">
      <ion-item
        v-for="opt in themeOptions"
        :key="opt.value"
        button
        :detail="false"
        class="toolbar-menu-option"
        :class="{ 'toolbar-menu-option--active': theme === opt.value }"
        @click="selectTheme(opt.value)"
      >
        <ion-icon
          slot="start"
          class="toolbar-menu-popover__icon"
          :icon="opt.icon"
          aria-hidden="true"
        />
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
  checkmarkOutline,
  chevronDownOutline,
} from 'ionicons/icons'
import { useTheme } from '@/composables/useTheme'
import { dismissSiblingToolbarMenus } from '@/utils/toolbarMenuPopover'

const props = defineProps({
  showLabel: { type: Boolean, default: false },
  idPrefix: { type: String, default: 'theme' },
})

const { t } = useI18n()
const { setTheme, getTheme } = useTheme()

const theme = ref('light')

const themeOptions = [
  { value: 'light', labelKey: 'settings.themeLight', icon: sunnyOutline },
  { value: 'dark', labelKey: 'settings.themeDark', icon: moonOutline },
]

const triggerId = computed(() => `${props.idPrefix}-toggle-trigger`)

const currentIcon = computed(() => {
  const match = themeOptions.find((opt) => opt.value === theme.value)
  return match?.icon ?? sunnyOutline
})

const currentLabel = computed(() => {
  const match = themeOptions.find((opt) => opt.value === theme.value)
  return match ? t(match.labelKey) : t('settings.theme')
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
  --color: var(--color-text-secondary);
  margin: 0;
  text-transform: none;
}

.theme-toggle--labeled {
  --background: transparent;
  --background-hover: color-mix(in srgb, var(--color-bg-elevated) 90%, transparent);
  --background-activated: color-mix(in srgb, var(--color-bg-elevated) 90%, transparent);
  --color: var(--color-text);
  --border-width: 0;
  --border-color: transparent;
  --border-radius: var(--radius-full);
  --padding-start: 12px;
  --padding-end: 10px;
  --box-shadow: none;
  min-height: var(--layout-control-height);
  height: var(--layout-control-height);
  font-weight: var(--font-weight-semibold);
}

.theme-toggle__icon {
  margin-inline-end: 0;
  font-size: 1.15rem;
  color: var(--color-primary);
}

.theme-toggle__label {
  margin-inline-start: 6px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.theme-toggle__chevron {
  margin-inline-start: 4px;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  transition: transform var(--duration-fast) var(--ease-out);
}

.theme-toggle.ion-activated .theme-toggle__chevron {
  transform: translateY(1px);
}

.theme-toggle__list {
  min-width: 188px;
}

.theme-toggle__list :deep(.toolbar-menu-popover__icon) {
  margin-inline-end: 12px;
  font-size: 1.15rem;
  color: var(--color-primary);
}
</style>

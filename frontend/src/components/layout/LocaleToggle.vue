<template>
  <ion-button
    :id="triggerId"
    fill="clear"
    class="locale-toggle"
    :class="{ 'locale-toggle--labeled': showLabel }"
    :aria-label="t('settings.language')"
  >
    <FlagIcon :code="locale" size="sm" class="locale-toggle__flag" />
    <span class="locale-toggle__code">{{ currentCode }}</span>
    <ion-icon
      v-if="showLabel"
      class="locale-toggle__chevron"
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
    <ion-list lines="none" class="locale-toggle__list">
      <ion-item
        v-for="opt in options"
        :key="opt.value"
        button
        :detail="false"
        class="toolbar-menu-option"
        :class="{ 'toolbar-menu-option--active': locale === opt.value }"
        @click="selectLocale(opt.value)"
      >
        <span slot="start" class="locale-toggle__option-flag">
          <FlagIcon :code="opt.value" size="md" />
        </span>
        <ion-label>{{ opt.label }}</ion-label>
        <ion-icon
          v-if="locale === opt.value"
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
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  IonButton,
  IonIcon,
  IonPopover,
  IonList,
  IonItem,
  IonLabel,
} from '@ionic/vue'
import { checkmarkOutline, chevronDownOutline } from 'ionicons/icons'
import FlagIcon from '@/components/ui/FlagIcon.vue'
import { useLocale } from '@/composables/useLocale'
import { dismissSiblingToolbarMenus } from '@/utils/toolbarMenuPopover'

const props = defineProps({
  showLabel: { type: Boolean, default: false },
  idPrefix: { type: String, default: 'locale' },
})

const { t } = useI18n()
const { locale, options } = useLocale()

const triggerId = computed(() => `${props.idPrefix}-toggle-trigger`)
const currentCode = computed(() => locale.value.toUpperCase())

function selectLocale(value) {
  locale.value = value
}
</script>

<style scoped>
.locale-toggle {
  --color: var(--color-text-secondary);
  margin: 0;
  text-transform: none;
}

.locale-toggle--labeled {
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

.locale-toggle__flag {
  /* Spacing via adjacent text, same as theme-toggle__icon ? label */
  flex-shrink: 0;
}

.locale-toggle__code {
  margin-inline-start: 6px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-primary);
}

.locale-toggle--labeled .locale-toggle__code {
  font-size: var(--font-size-sm);
}

.locale-toggle__chevron {
  margin-inline-start: 4px;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  transition: transform var(--duration-fast) var(--ease-out);
}

.locale-toggle.ion-activated .locale-toggle__chevron {
  transform: translateY(1px);
}

.locale-toggle__list {
  min-width: 188px;
}

.locale-toggle__option-flag {
  display: inline-flex;
  align-items: center;
}
</style>

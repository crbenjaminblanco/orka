<template>
  <ion-button
    :id="triggerId"
    fill="clear"
    class="currency-toggle"
    :class="{ 'currency-toggle--labeled': showLabel }"
    :aria-label="t('home.currencyFilter')"
  >
    <span class="currency-toggle__code">{{ currentLabel }}</span>
    <ion-icon
      v-if="showLabel"
      class="currency-toggle__chevron"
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
    <ion-list lines="none" class="currency-toggle__list">
      <ion-item
        v-for="opt in options"
        :key="opt.id"
        button
        :detail="false"
        class="toolbar-menu-option"
        :class="{ 'toolbar-menu-option--active': currencyTab === opt.id }"
        @click="setCurrencyTab(opt.id)"
      >
        <ion-label>
          <span class="currency-toggle__option-label">{{ opt.label }}</span>
          <span class="currency-toggle__option-hint">{{ opt.hint }}</span>
        </ion-label>
        <ion-icon
          v-if="currencyTab === opt.id"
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
import {
  CURRENCY_FILTER_TOTAL,
  CURRENCY_FILTER_USD_ALL,
  useCurrencyFilter,
} from '@/composables/useCurrencyFilter'
import { dismissSiblingToolbarMenus } from '@/utils/toolbarMenuPopover'

const props = defineProps({
  showLabel: { type: Boolean, default: false },
  idPrefix: { type: String, default: 'currency' },
})

const { t } = useI18n()
const { currencyTab, setCurrencyTab } = useCurrencyFilter()

const triggerId = computed(() => `${props.idPrefix}-toggle-trigger`)

const options = computed(() => [
  {
    id: CURRENCY_FILTER_TOTAL,
    label: t('settings.currencyConvertCrc'),
    hint: t('home.currencyTotalHint'),
  },
  {
    id: CURRENCY_FILTER_USD_ALL,
    label: t('settings.currencyConvertUsd'),
    hint: t('home.currencyUsdAllHint'),
  },
  {
    id: 'CRC',
    label: t('settings.currencyOnlyCrc'),
    hint: t('home.currencyCrcHint'),
  },
  {
    id: 'USD',
    label: t('settings.currencyOnlyUsd'),
    hint: t('home.currencyUsdHint'),
  },
])

const currentLabel = computed(() => {
  if (currencyTab.value === CURRENCY_FILTER_TOTAL) {
    return t('settings.currencyConvertCrcShort')
  }
  if (currencyTab.value === CURRENCY_FILTER_USD_ALL) {
    return t('settings.currencyConvertUsdShort')
  }
  return currencyTab.value
})
</script>

<style scoped>
.currency-toggle {
  --color: var(--color-text-secondary);
  margin: 0;
  text-transform: none;
}

.currency-toggle--labeled {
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

.currency-toggle__code {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-primary);
}

.currency-toggle__chevron {
  margin-inline-start: 4px;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  transition: transform var(--duration-fast) var(--ease-out);
}

.currency-toggle.ion-activated .currency-toggle__chevron {
  transform: translateY(1px);
}

.currency-toggle__list {
  min-width: 220px;
}

.currency-toggle__option-label {
  display: block;
  font-weight: var(--font-weight-semibold);
}

.currency-toggle__option-hint {
  display: block;
  margin-top: 2px;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}
</style>

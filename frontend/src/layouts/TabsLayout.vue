<template>
  <ion-page>
    <ion-tabs class="tabs-shell">
      <ion-router-outlet />
      <ion-tab-bar slot="bottom" class="tab-bar">
        <div class="tab-bar__rail">
          <div class="tab-bar__brand">
            <BrandMark size="sm" :show-wordmark="true" />
          </div>
          <ion-tab-button tab="home" href="/tabs/home">
            <ion-icon :icon="gridOutline" />
            <ion-label>{{ t('nav.home') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="income" href="/tabs/income">
            <ion-icon :icon="trendingUpOutline" />
            <ion-label>{{ t('nav.income') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="expenses" href="/tabs/expenses">
            <ion-icon :icon="trendingDownOutline" />
            <ion-label>{{ t('nav.expenses') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="loans" href="/tabs/loans">
            <ion-icon :icon="walletOutline" />
            <ion-label>{{ t('nav.loans') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="analytics" href="/tabs/analytics">
            <ion-icon :icon="pieChartOutline" />
            <ion-label>{{ t('nav.analytics') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="salary" href="/tabs/salary">
            <ion-icon :icon="calculatorOutline" />
            <ion-label>{{ t('nav.salary') }}</ion-label>
          </ion-tab-button>
          <div class="tab-bar__actions">
            <ToolbarActions variant="desktop" id-prefix="desktop-header" />
          </div>
        </div>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import {
  IonPage,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
} from '@ionic/vue'
import {
  gridOutline,
  pieChartOutline,
  trendingDownOutline,
  trendingUpOutline,
  walletOutline,
  calculatorOutline,
} from 'ionicons/icons'
import BrandMark from '@/components/ui/BrandMark.vue'
import ToolbarActions from '@/components/layout/ToolbarActions.vue'
import { provideCurrencyFilter } from '@/composables/useCurrencyFilter'
import { providePeriodFilter } from '@/composables/usePeriodFilter'
import { useFinanceTabFilterLifecycle } from '@/composables/useFinanceTabFilter'

const { t } = useI18n()

provideCurrencyFilter()
providePeriodFilter()
useFinanceTabFilterLifecycle()
</script>

<style scoped>
.tab-bar {
  --padding-start: 0;
  --padding-end: 0;
}

.tab-bar__brand,
.tab-bar__actions {
  display: none;
}

/* Mobile: rail is transparent so tab buttons stay direct flex children of the bar */
.tab-bar__rail {
  display: contents;
}

@media (min-width: 1024px) {
  .tab-bar {
    --background: color-mix(in srgb, var(--color-bg-elevated) 94%, transparent);
    height: var(--layout-header-height);
  }

  /*
   * Desktop rail: same max-width + padding as .page-container / .layout-inline
   * so brand, nav, and language/theme line up with page content.
   */
  .tab-bar__rail {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    width: min(100%, var(--layout-shell-max));
    max-width: var(--layout-shell-max);
    flex: 0 1 var(--layout-shell-max);
    height: 100%;
    margin-inline: auto;
    padding-inline: var(--layout-page-padding-x);
    gap: 0;
    min-width: 0;
  }

  .tab-bar__brand {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    height: var(--layout-control-height);
    margin-inline-end: 16px;
    padding-inline-end: 16px;
    border-inline-end: 1px solid var(--color-border);
  }

  .tab-bar__actions {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    height: auto;
    min-height: var(--layout-control-height);
    margin-inline-start: auto;
    padding-inline-start: 16px;
    border-inline-start: 1px solid var(--color-border);
    min-width: 0;
    overflow: visible;
    z-index: 2;
  }

  .tabs-shell :deep(ion-tab-button) {
    --color: var(--color-text-secondary);
    --color-selected: var(--color-primary);
    flex: 0 0 auto;
    flex-direction: row;
    justify-content: center;
    align-items: center;
  }

  .tabs-shell :deep(ion-tab-button.tab-selected) {
    color: var(--color-primary);
    font-weight: var(--font-weight-semibold);
  }

  .tabs-shell :deep(ion-tab-button ion-icon) {
    font-size: 16px;
    margin-bottom: 0;
    margin-inline-end: 8px;
  }

  .tabs-shell :deep(ion-tab-button ion-label) {
    font-size: var(--font-size-sm);
    letter-spacing: var(--letter-spacing-tight);
  }
}
</style>

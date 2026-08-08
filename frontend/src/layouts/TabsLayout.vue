<template>
  <ion-page>
    <ion-tabs class="tabs-shell">
      <ion-router-outlet />
      <ion-tab-bar slot="bottom" class="tab-bar">
        <div class="tab-bar__brand" aria-hidden="true">
          <BrandMark size="sm" />
        </div>
        <ion-tab-button tab="home" href="/tabs/home">
          <ion-icon :icon="gridOutline" />
          <ion-label>{{ t('nav.home') }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="expenses" href="/tabs/expenses">
          <ion-icon :icon="trendingDownOutline" />
          <ion-label>{{ t('nav.expenses') }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="income" href="/tabs/income">
          <ion-icon :icon="trendingUpOutline" />
          <ion-label>{{ t('nav.income') }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="loans" href="/tabs/loans">
          <ion-icon :icon="walletOutline" />
          <ion-label>{{ t('nav.loans') }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="salary" href="/tabs/salary">
          <ion-icon :icon="calculatorOutline" />
          <ion-label>{{ t('nav.salary') }}</ion-label>
        </ion-tab-button>
        <div class="tab-bar__actions">
          <ToolbarActions />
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
  trendingDownOutline,
  trendingUpOutline,
  walletOutline,
  calculatorOutline,
} from 'ionicons/icons'
import BrandMark from '@/components/ui/BrandMark.vue'
import ToolbarActions from '@/components/layout/ToolbarActions.vue'
import { useFinanceTabFilterLifecycle } from '@/composables/useFinanceTabFilter'

const { t } = useI18n()

useFinanceTabFilterLifecycle()
</script>

<style scoped>
.tab-bar {
  --background: color-mix(in srgb, var(--color-bg-elevated) 94%, transparent);
}

.tab-bar__brand,
.tab-bar__actions {
  display: none;
}

@media (min-width: 1024px) {
  .tab-bar {
    --background: color-mix(in srgb, var(--color-bg-elevated) 90%, transparent);
  }

  .tab-bar__brand {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    margin-inline-end: 8px;
    padding-inline-end: 20px;
    border-inline-end: 1px solid var(--color-border);
  }

  .tab-bar__actions {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    margin-inline-start: auto;
    padding-inline-start: 16px;
    border-inline-start: 1px solid var(--color-border);
  }

  .tabs-shell :deep(ion-tab-button) {
    --color-selected: var(--color-primary);
    flex: 0 0 auto;
  }

  .tabs-shell :deep(ion-tab-button.tab-selected) {
    color: var(--color-primary);
  }

  .tabs-shell :deep(ion-tab-button ion-icon) {
    font-size: 18px;
    margin-bottom: 0;
    margin-inline-end: 6px;
  }

  .tabs-shell :deep(ion-tab-button) {
    flex-direction: row;
    justify-content: center;
  }
}
</style>

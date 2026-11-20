<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <PagePeriodFilter :title="t('nav.expenses')" />
      <LoadingState v-if="loading || periodLoading" />
      <div v-else class="tab-page page-container">
        <TabChartPanel
          v-if="viewItems.length"
          type="expense"
          :items="viewItems"
          :currency-tab="currencyTab"
          :display-currency="displayCurrency"
          :empty-message="viewEmptyLabel"
        />
        <TransactionList
          :items="viewItems"
          :empty-message="viewEmptyLabel"
          transaction-type="expense"
          route-type="expenses"
        />
      </div>
      <AppMobileFooter v-if="!loading && !periodLoading" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonPage, IonContent } from '@ionic/vue'
import PagePeriodFilter from '@/components/layout/PagePeriodFilter.vue'
import AppMobileFooter from '@/components/layout/AppMobileFooter.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import TransactionList from '@/components/transaction/TransactionList.vue'
import TabChartPanel from '@/components/charts/TabChartPanel.vue'
import { useFinances } from '@/composables/useFinances'
import {
  useCurrencyFilter,
  useCurrencyScopedItems,
} from '@/composables/useCurrencyFilter'

const { t } = useI18n()
const { filteredExpenses, loading, periodLoading, loadData } = useFinances()
const { displayCurrency } = useCurrencyFilter()
const { currencyTab, viewItems, viewEmptyLabel } = useCurrencyScopedItems(
  () => filteredExpenses.value,
)

onMounted(loadData)
</script>

<style scoped>
.tab-page {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-top: 4px;
}

.tab-page :deep(.list-organize) {
  border-color: color-mix(in srgb, var(--color-expense) 14%, var(--color-border));
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--color-expense-muted) 40%, var(--color-bg-muted)) 0%,
      var(--color-bg-muted) 70%
    );
  box-shadow:
    0 6px 16px color-mix(in srgb, var(--color-expense) 7%, transparent),
    inset 0 1px 0 color-mix(in srgb, #ffffff 40%, transparent);
}

.tab-page :deep(.transaction-list__card) {
  border-color: color-mix(in srgb, var(--color-expense) 14%, var(--color-border));
  background:
    radial-gradient(
      ellipse 90% 70% at 100% 0%,
      color-mix(in srgb, var(--color-expense) 10%, transparent),
      transparent 55%
    ),
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-expense-muted) 28%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 32%
    );
  box-shadow:
    0 8px 22px color-mix(in srgb, var(--color-expense) 8%, transparent),
    var(--shadow-sm);
}

@media (min-width: 1024px) {
  .tab-page {
    padding-top: 8px;
  }
}
</style>

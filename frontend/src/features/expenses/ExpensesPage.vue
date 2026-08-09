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

@media (min-width: 1024px) {
  .tab-page {
    padding-top: 12px;
    gap: 8px;
  }
}
</style>

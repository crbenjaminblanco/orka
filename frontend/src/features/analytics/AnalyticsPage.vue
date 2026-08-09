<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <PagePeriodFilter :title="t('nav.analytics')" />
      <LoadingState v-if="loading || periodLoading" />
      <div v-else-if="errorKey" class="analytics-page__error page-container">
        <EmptyState :message="t(errorKey)" />
        <p class="analytics-page__error-hint">{{ t('common.loadErrorHint') }}</p>
        <ion-button fill="outline" @click="reloadData">{{ t('common.retry') }}</ion-button>
      </div>

      <div v-else class="analytics-page page-container">
        <section class="analytics-page__flow">
          <HomeFlowFilters v-model:place="flowPlace" />

          <PeriodOverviewChart
            :expenses="viewExpenses"
            :income="viewIncome"
            :loans="viewLoans"
            :currency-tab="currencyTab"
            :scoped-to-items="true"
            :empty-message="viewEmptyLabel"
            :empty-action="emptyAction"
            :empty-action-label="emptyActionLabel"
          />
        </section>

        <section v-if="hasBreakdowns" class="analytics-page__breakdowns">
          <TabChartPanel
            v-if="viewIncome.length"
            type="income"
            :items="viewIncome"
            :currency-tab="currencyTab"
            :display-currency="displayCurrency"
            :empty-message="viewEmptyLabel"
          />
          <TabChartPanel
            v-if="viewExpenses.length"
            type="expense"
            :items="viewExpenses"
            :currency-tab="currencyTab"
            :display-currency="displayCurrency"
            :empty-message="viewEmptyLabel"
          />
          <TabChartPanel
            v-if="viewLoans.length"
            type="loan"
            :items="viewLoans"
            :currency-tab="currencyTab"
            :display-currency="displayCurrency"
            :empty-message="viewEmptyLabel"
          />
        </section>
      </div>

      <AppMobileFooter v-if="!loading && !errorKey" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonPage, IonContent, IonButton } from '@ionic/vue'
import PagePeriodFilter from '@/components/layout/PagePeriodFilter.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import PeriodOverviewChart from '@/components/home/PeriodOverviewChart.vue'
import HomeFlowFilters from '@/components/home/HomeFlowFilters.vue'
import TabChartPanel from '@/components/charts/TabChartPanel.vue'
import AppMobileFooter from '@/components/layout/AppMobileFooter.vue'
import { useFinances } from '@/composables/useFinances'
import { usePeriodEmptyLabel, focusPeriodFilterTabs } from '@/composables/usePeriodFilter'
import { isCombinedCurrencyTab, useCurrencyFilter } from '@/composables/useCurrencyFilter'
import { scopeHomeItems } from '@/utils/homeCharts'

const { t } = useI18n()
const periodEmptyLabel = usePeriodEmptyLabel()
const { currencyTab, displayCurrency } = useCurrencyFilter()
const {
  loading,
  periodLoading,
  errorKey,
  filteredExpenses,
  filteredIncome,
  filteredLoans,
  loadData,
  reloadData,
} = useFinances()

const flowPlace = ref('all')

const homeScope = computed(() =>
  scopeHomeItems(filteredExpenses.value, filteredIncome.value, filteredLoans.value, {
    place: flowPlace.value,
    currencyTab: currencyTab.value,
  }),
)

const viewExpenses = computed(() => homeScope.value.expenses)
const viewIncome = computed(() => homeScope.value.income)
const viewLoans = computed(() => homeScope.value.loans)

const hasBreakdowns = computed(
  () =>
    viewExpenses.value.length > 0 ||
    viewIncome.value.length > 0 ||
    viewLoans.value.length > 0,
)

const periodItemCount = computed(
  () =>
    (filteredExpenses.value?.length || 0) +
    (filteredIncome.value?.length || 0) +
    (filteredLoans.value?.length || 0),
)

const placeItemCount = computed(
  () =>
    homeScope.value.placeExpenses.length +
    homeScope.value.placeIncome.length +
    homeScope.value.placeLoans.length,
)

const viewItemCount = computed(
  () => viewExpenses.value.length + viewIncome.value.length + viewLoans.value.length,
)

const viewEmptyLabel = computed(() => {
  if (periodItemCount.value === 0) return periodEmptyLabel.value
  if (flowPlace.value !== 'all' && placeItemCount.value === 0) {
    return t('home.placeEmptyExpandPeriod', {
      place: t(`home.places.${flowPlace.value}`),
    })
  }
  if (!isCombinedCurrencyTab(currencyTab.value) && viewItemCount.value === 0) {
    return t('home.currencyEmpty', { currency: currencyTab.value })
  }
  if (viewItemCount.value === 0) {
    return t('home.placeEmptyExpandPeriod', {
      place: t(`home.places.${flowPlace.value}`),
    })
  }
  return periodEmptyLabel.value
})

const emptyAction = computed(() => {
  if (periodItemCount.value === 0) return focusPeriodFilterTabs
  if (flowPlace.value !== 'all' && placeItemCount.value === 0) return focusPeriodFilterTabs
  if (!isCombinedCurrencyTab(currencyTab.value) && viewItemCount.value === 0) return null
  if (viewItemCount.value === 0) return focusPeriodFilterTabs
  return null
})

const emptyActionLabel = computed(() =>
  emptyAction.value ? t('home.placeEmptyGoToPeriod') : '',
)

onMounted(loadData)
</script>

<style scoped>
.analytics-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: var(--layout-section-gap);
}

.analytics-page__error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding-top: 24px;
}

.analytics-page__error-hint {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-align: center;
}

.analytics-page__flow,
.analytics-page__breakdowns {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.analytics-page__breakdowns {
  gap: 12px;
}

@media (min-width: 1024px) {
  .analytics-page {
    padding-top: 8px;
  }
}
</style>

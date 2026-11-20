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

          <HomeFlowHighlights
            :income="viewFlow.income"
            :expense="viewFlow.expense"
            :income-count="viewIncome.length"
            :expense-count="viewExpenses.length + viewLoans.length"
            :currency="displayCurrency"
          />

          <PeriodAxisChart
            :expenses="viewExpenses"
            :income="viewIncome"
            :loans="viewLoans"
            :currency-tab="currencyTab"
            :filter="periodFilter"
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
            v-if="viewOutflowItems.length"
            type="expense"
            :items="viewOutflowItems"
            :currency-tab="currencyTab"
            :display-currency="displayCurrency"
            :empty-message="viewEmptyLabel"
            :title="t('charts.periodAxis.expense')"
          />

          <div v-if="viewLoans.length" class="analytics-page__loan-chart">
            <p class="analytics-page__loan-chart-hint">{{ t('charts.loan.scopeHint') }}</p>
            <ChartModeFilter
              v-model="loanScope"
              class="analytics-page__chips"
              :modes="loanScopeModes"
              :aria-label="t('charts.loan.scopeLabel')"
            />
            <TabChartPanel
              v-if="scopedLoans.length"
              type="loan"
              :items="scopedLoans"
              :currency-tab="currencyTab"
              :display-currency="displayCurrency"
              :empty-message="viewEmptyLabel"
            />
          </div>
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
import PeriodAxisChart from '@/components/charts/PeriodAxisChart.vue'
import HomeFlowFilters from '@/components/home/HomeFlowFilters.vue'
import HomeFlowHighlights from '@/components/home/HomeFlowHighlights.vue'
import TabChartPanel from '@/components/charts/TabChartPanel.vue'
import ChartModeFilter from '@/components/charts/ChartModeFilter.vue'
import AppMobileFooter from '@/components/layout/AppMobileFooter.vue'
import { useFinances } from '@/composables/useFinances'
import { usePeriodEmptyLabel, focusPeriodFilterTabs, periodFilter } from '@/composables/usePeriodFilter'
import { isCombinedCurrencyTab, useCurrencyFilter } from '@/composables/useCurrencyFilter'
import { scopeHomeItems, buildHomeFlow } from '@/utils/homeCharts'
import {
  filterByLoanScope,
  LOAN_SCOPE,
} from '@/utils/properties'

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
const loanScope = ref(LOAN_SCOPE.ALL)

const loanScopeModes = computed(() => [
  { id: LOAN_SCOPE.ALL, label: t('charts.loan.scope.all') },
  { id: LOAN_SCOPE.MORTGAGE, label: t('charts.loan.scope.mortgage') },
  { id: LOAN_SCOPE.OTHER, label: t('charts.loan.scope.other') },
])

const homeScope = computed(() =>
  scopeHomeItems(filteredExpenses.value, filteredIncome.value, filteredLoans.value, {
    place: flowPlace.value,
    currencyTab: currencyTab.value,
  }),
)

const viewExpenses = computed(() => homeScope.value.expenses)
const viewIncome = computed(() => homeScope.value.income)
const viewLoans = computed(() => homeScope.value.loans)

/** Same Entra / Sale as Home: gastos include loan installments. */
const viewFlow = computed(() =>
  buildHomeFlow({
    expenses: viewExpenses.value,
    income: viewIncome.value,
    loans: viewLoans.value,
    currencyTab: currencyTab.value,
  }),
)

const viewOutflowItems = computed(() => [...viewExpenses.value, ...viewLoans.value])

const scopedLoans = computed(() =>
  filterByLoanScope(viewLoans.value, loanScope.value),
)

const hasBreakdowns = computed(
  () =>
    viewOutflowItems.value.length > 0 ||
    viewIncome.value.length > 0 ||
    scopedLoans.value.length > 0,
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
  gap: var(--space-3);
  min-width: 0;
}

.analytics-page__chips {
  margin: 0;
}

.analytics-page__loan-chart {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.analytics-page__loan-chart-hint {
  margin: 0;
  font-size: var(--font-size-meta);
  color: var(--color-text-muted);
  line-height: var(--line-height-normal);
}

.analytics-page__breakdowns {
  gap: var(--space-3);
}

@media (min-width: 640px) {
  .analytics-page__flow,
  .analytics-page__breakdowns {
    gap: var(--layout-stack);
  }
}

@media (min-width: 1024px) {
  .analytics-page {
    padding-top: 8px;
  }
}
</style>

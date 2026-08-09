<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <PagePeriodFilter :title="t('nav.home')" />
      <LoadingState v-if="loading || periodLoading" />
      <div v-else-if="errorKey" class="home-page__error page-container">
        <EmptyState :message="t(errorKey)" />
        <p class="home-page__error-hint">{{ t('common.loadErrorHint') }}</p>
        <ion-button fill="outline" @click="retryLoad">{{ t('common.retry') }}</ion-button>
      </div>

      <div v-else class="home-page page-container">
        <section class="home-page__flow">
          <HomeFlowFilters v-model:place="flowPlace" />

          <HomeFlowHighlights
            :income="viewFlow.income"
            :expense="viewFlow.expense"
            :income-count="viewIncome.length"
            :expense-count="viewExpenses.length + viewLoans.length"
            :currency="displayCurrency"
          />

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

        <section v-if="hasBreakdowns" class="home-page__breakdowns">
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

        <section class="home-page__accounts">
          <header class="home-page__hero home-page__hero--accounts">
            <p class="home-page__greeting">{{ t('accounts.title') }}</p>
          </header>
          <AccountsPanel :accounts="viewAccounts" />
        </section>
      </div>

      <AppMobileFooter v-if="!loading && !errorKey" show-about />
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
import AccountsPanel from '@/components/home/AccountsPanel.vue'
import PeriodOverviewChart from '@/components/home/PeriodOverviewChart.vue'
import HomeFlowFilters from '@/components/home/HomeFlowFilters.vue'
import HomeFlowHighlights from '@/components/home/HomeFlowHighlights.vue'
import TabChartPanel from '@/components/charts/TabChartPanel.vue'
import AppMobileFooter from '@/components/layout/AppMobileFooter.vue'
import { useFinances } from '@/composables/useFinances'
import { usePeriodEmptyLabel, focusPeriodFilterTabs } from '@/composables/usePeriodFilter'
import { CURRENCY_FILTER_TOTAL, useCurrencyFilter } from '@/composables/useCurrencyFilter'
import { buildHomeFlow, scopeHomeItems } from '@/utils/homeCharts'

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
  accounts,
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

const viewAccounts = computed(() => {
  const list = accounts.value || []
  if (currencyTab.value === CURRENCY_FILTER_TOTAL) return list
  return list.filter((account) =>
    (account?.monedas || []).includes(currencyTab.value),
  )
})

const viewFlow = computed(() =>
  buildHomeFlow({
    expenses: viewExpenses.value,
    income: viewIncome.value,
    loans: viewLoans.value,
    currencyTab: currencyTab.value,
  }),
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
  if (currencyTab.value !== CURRENCY_FILTER_TOTAL && viewItemCount.value === 0) {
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
  if (currencyTab.value !== CURRENCY_FILTER_TOTAL && viewItemCount.value === 0) return null
  if (viewItemCount.value === 0) return focusPeriodFilterTabs
  return null
})

const emptyActionLabel = computed(() =>
  emptyAction.value ? t('home.placeEmptyGoToPeriod') : '',
)

function retryLoad() {
  reloadData()
}

onMounted(loadData)
</script>

<style scoped>
.home-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: var(--layout-section-gap);
}

.home-page__error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding-top: 24px;
}

.home-page__error-hint {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-align: center;
}

.home-page__flow {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.home-page__breakdowns {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.home-page__accounts {
  min-width: 0;
}

.home-page__hero {
  padding: 8px 0 16px;
  animation: home-rise var(--duration-normal) var(--ease-out);
}

.home-page__greeting {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  margin: 0;
}

.home-page__hero--accounts {
  padding-top: 4px;
}

@media (min-width: 1024px) {
  .home-page {
    padding-top: 8px;
  }

  .home-page__flow {
    gap: 14px;
  }

  .home-page__greeting {
    font-size: var(--font-size-3xl);
  }
}

@keyframes home-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-page__hero {
    animation: none;
  }
}
</style>

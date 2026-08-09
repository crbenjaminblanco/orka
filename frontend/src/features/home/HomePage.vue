<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <PagePeriodFilter v-if="!errorKey" variant="home" :title="homeTitle">
        <template v-if="!loading && !periodLoading" #prefilter>
          <HomeFlowHighlights
            :income="highlightFlow.income"
            :expense="highlightFlow.expense"
            :income-count="highlightIncome.length"
            :expense-count="highlightExpenses.length + highlightLoans.length"
            :currency="displayCurrency"
          />
          <BudgetPulse
            :net="budgetInsight.net"
            :income="budgetInsight.income"
            :expense="budgetInsight.expense"
            :savings-rate="budgetInsight.savingsRate"
            :target-savings-rate="budgetInsight.targetSavingsRate"
            :allocation="budgetInsight.allocation"
            :status="budgetInsight.status"
            :currency="displayCurrency"
          />
          <LoanHubSummary
            v-if="showZeroHub"
            variant="zero"
            :items="zeroRateItems"
            :period-interest="zeroPeriodInterest"
            :period-principal="zeroPeriodPrincipal"
            :currency-tab="currencyTab"
            :currency="displayCurrency"
          />
          <LoanHubSummary
            v-if="showDebtHub"
            variant="debts"
            :items="interestDebtItems"
            :period-interest="interestDebtPeriodInterest"
            :period-principal="interestDebtPeriodPrincipal"
            :currency-tab="currencyTab"
            :currency="displayCurrency"
          />
          <LoanHubSummary
            v-if="showMortgageHub"
            variant="mortgage"
            :items="mortgageItems"
            :period-interest="mortgagePeriodInterest"
            :period-principal="mortgagePeriodPrincipal"
            :currency-tab="currencyTab"
            :currency="displayCurrency"
          />
        </template>
      </PagePeriodFilter>
      <LoadingState v-if="loading || periodLoading" />
      <div v-else-if="errorKey" class="home-page__error page-container">
        <EmptyState :message="t(errorKey)" />
        <p class="home-page__error-hint">{{ t('common.loadErrorHint') }}</p>
        <ion-button fill="outline" @click="retryLoad">{{ t('common.retry') }}</ion-button>
      </div>

      <div v-else class="home-page page-container">
        <section v-if="showAccounts" class="home-page__accounts">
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
import BudgetPulse from '@/components/home/BudgetPulse.vue'
import HomeFlowHighlights from '@/components/home/HomeFlowHighlights.vue'
import AppMobileFooter from '@/components/layout/AppMobileFooter.vue'
import LoanHubSummary from '@/components/loan/LoanHubSummary.vue'
import { useFinances } from '@/composables/useFinances'
import { isCombinedCurrencyTab, useCurrencyFilter } from '@/composables/useCurrencyFilter'
import {
  buildBudgetInsight,
  buildHomeFlow,
  filterItemsByCurrencyTab,
  scopeHomeItems,
} from '@/utils/homeCharts'
import { amountForCurrencyTab, isMortgageLoan, isZeroRateLoan } from '@/utils/tabCharts'
import { fetchMe } from '@/services/financeApi'

const { t } = useI18n()
const { currencyTab, displayCurrency } = useCurrencyFilter()
const {
  loading,
  periodLoading,
  errorKey,
  filteredExpenses,
  filteredIncome,
  filteredLoans,
  loans,
  accounts,
  loadData,
  reloadData,
} = useFinances()

const userName = ref('')

const homeTitle = computed(() => {
  const name = userName.value.trim()
  if (name) return t('home.greeting', { name })
  return t('home.greetingFallback')
})

async function loadUser() {
  try {
    const me = await fetchMe()
    userName.value = String(me?.nombre || '').trim()
  } catch {
    userName.value = ''
  }
}

/** Portfolio loans — ignores period, respects currency. */
const portfolioItems = computed(() => {
  const list = (loans.value || []).filter((item) => item?.activo !== false)
  return filterItemsByCurrencyTab(list, currencyTab.value)
})

const interestDebtItems = computed(() =>
  portfolioItems.value.filter(
    (item) => !isMortgageLoan(item) && !isZeroRateLoan(item),
  ),
)

const zeroRateItems = computed(() =>
  portfolioItems.value.filter((item) => isZeroRateLoan(item)),
)

const mortgageItems = computed(() =>
  portfolioItems.value.filter((item) => isMortgageLoan(item)),
)

const showDebtHub = computed(
  () => !loading.value && interestDebtItems.value.length > 0,
)

const showZeroHub = computed(
  () => !loading.value && zeroRateItems.value.length > 0,
)

const showMortgageHub = computed(
  () => !loading.value && mortgageItems.value.length > 0,
)

function sumPeriodInterest(items) {
  const sum = items.reduce(
    (acc, item) =>
      acc +
      amountForCurrencyTab(item, currencyTab.value, {
        field: 'interes_cuota',
        crcField: 'interes_cuota_crc',
      }),
    0,
  )
  return Math.round(sum * 100) / 100
}

/** Principal portion of current installment: cuota − intereses. */
function sumPeriodPrincipal(items) {
  const sum = items.reduce((acc, item) => {
    const installment = amountForCurrencyTab(item, currencyTab.value, {
      field: 'monto',
      crcField: 'monto_crc',
    })
    const interest = amountForCurrencyTab(item, currencyTab.value, {
      field: 'interes_cuota',
      crcField: 'interes_cuota_crc',
    })
    return acc + Math.max(0, installment - interest)
  }, 0)
  return Math.round(sum * 100) / 100
}

const interestDebtPeriodInterest = computed(() =>
  sumPeriodInterest(interestDebtItems.value),
)

const mortgagePeriodInterest = computed(() =>
  sumPeriodInterest(mortgageItems.value),
)

const zeroPeriodInterest = computed(() =>
  sumPeriodInterest(zeroRateItems.value),
)

const interestDebtPeriodPrincipal = computed(() =>
  sumPeriodPrincipal(interestDebtItems.value),
)

const mortgagePeriodPrincipal = computed(() =>
  sumPeriodPrincipal(mortgageItems.value),
)

const zeroPeriodPrincipal = computed(() =>
  sumPeriodPrincipal(zeroRateItems.value),
)

/** Highlights — period flow (includes salary) + currency; never place/group. */
const highlightScope = computed(() =>
  scopeHomeItems(filteredExpenses.value, filteredIncome.value, filteredLoans.value, {
    place: 'all',
    currencyTab: currencyTab.value,
  }),
)

const highlightExpenses = computed(() => highlightScope.value.expenses)
const highlightIncome = computed(() => highlightScope.value.income)
const highlightLoans = computed(() => highlightScope.value.loans)

const highlightFlow = computed(() =>
  buildHomeFlow({
    expenses: highlightExpenses.value,
    income: highlightIncome.value,
    loans: highlightLoans.value,
    currencyTab: currencyTab.value,
  }),
)

const budgetInsight = computed(() =>
  buildBudgetInsight({
    expenses: highlightExpenses.value,
    income: highlightIncome.value,
    loans: highlightLoans.value,
    currencyTab: currencyTab.value,
  }),
)

const viewAccounts = computed(() => {
  const list = accounts.value || []
  if (isCombinedCurrencyTab(currencyTab.value)) return list
  return list.filter((account) =>
    (account?.monedas || []).includes(currencyTab.value),
  )
})

const showAccounts = computed(
  () => !loading.value && viewAccounts.value.length > 0,
)

function retryLoad() {
  reloadData()
  loadUser()
}

onMounted(() => {
  loadData()
  loadUser()
})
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

.home-page__accounts {
  min-width: 0;
}

.home-page__hero {
  padding: 4px 0 12px;
  animation: home-rise var(--duration-normal) var(--ease-out);
}

.home-page__greeting {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  margin: 0;
}

.home-page__hero--accounts {
  padding-top: 0;
}

@media (min-width: 1024px) {
  .home-page {
    padding-top: 8px;
  }

  .home-page__greeting {
    font-size: var(--font-size-2xl);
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

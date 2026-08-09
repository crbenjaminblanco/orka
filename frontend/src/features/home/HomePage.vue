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
        </template>
      </PagePeriodFilter>
      <LoadingState v-if="loading || periodLoading" />
      <div v-else-if="errorKey" class="home-page__error page-container">
        <EmptyState :message="t(errorKey)" />
        <p class="home-page__error-hint">{{ t('common.loadErrorHint') }}</p>
        <ion-button fill="outline" @click="retryLoad">{{ t('common.retry') }}</ion-button>
      </div>

      <div v-else class="home-page page-container">
        <section v-if="hasHubs" class="home-page__section">
          <button
            type="button"
            class="home-page__disclose"
            :aria-expanded="hubsOpen"
            @click="hubsOpen = !hubsOpen"
          >
            <span class="home-page__disclose-copy">
              <span class="home-page__disclose-label">{{ t('loans.hub.sectionTitle') }}</span>
              <span class="home-page__disclose-meta">{{ hubMeta }}</span>
            </span>
            <ion-icon
              class="home-page__disclose-chevron"
              :class="{ 'home-page__disclose-chevron--open': hubsOpen }"
              :icon="chevronDownOutline"
              aria-hidden="true"
            />
          </button>
          <div v-show="hubsOpen || isWide" class="home-page__disclose-body">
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
          </div>
        </section>

        <section v-if="showAccounts" class="home-page__section home-page__accounts">
          <button
            type="button"
            class="home-page__disclose"
            :aria-expanded="accountsOpen"
            @click="accountsOpen = !accountsOpen"
          >
            <span class="home-page__disclose-copy">
              <span class="home-page__disclose-label">{{ t('accounts.title') }}</span>
              <span class="home-page__disclose-meta">
                {{ t('accounts.sectionCount', { count: viewAccounts.length }) }}
              </span>
            </span>
            <ion-icon
              class="home-page__disclose-chevron"
              :class="{ 'home-page__disclose-chevron--open': accountsOpen }"
              :icon="chevronDownOutline"
              aria-hidden="true"
            />
          </button>
          <div v-show="accountsOpen || isWide" class="home-page__disclose-body">
            <AccountsPanel :accounts="viewAccounts" />
          </div>
        </section>
      </div>

      <AppMobileFooter v-if="!loading && !errorKey" show-about />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonPage, IonContent, IonButton, IonIcon } from '@ionic/vue'
import { chevronDownOutline } from 'ionicons/icons'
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
import { amountForCurrencyTab, partitionLoansByKind } from '@/utils/tabCharts'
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
const hubsOpen = ref(false)
const accountsOpen = ref(false)
const isWide = ref(
  typeof window !== 'undefined' ? window.matchMedia('(min-width: 640px)').matches : false,
)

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

const loanBuckets = computed(() => partitionLoansByKind(portfolioItems.value))

const interestDebtItems = computed(() => loanBuckets.value.consumer)
const zeroRateItems = computed(() => loanBuckets.value.zero)
const mortgageItems = computed(() => loanBuckets.value.mortgage)

const showDebtHub = computed(
  () => !loading.value && interestDebtItems.value.length > 0,
)

const showZeroHub = computed(
  () => !loading.value && zeroRateItems.value.length > 0,
)

const showMortgageHub = computed(
  () => !loading.value && mortgageItems.value.length > 0,
)

const hasHubs = computed(
  () => showDebtHub.value || showZeroHub.value || showMortgageHub.value,
)

const hubCount = computed(() => {
  let n = 0
  if (showZeroHub.value) n += 1
  if (showDebtHub.value) n += 1
  if (showMortgageHub.value) n += 1
  return n
})

const hubMeta = computed(() => t('loans.hub.sectionCount', { count: hubCount.value }))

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

function syncWide(event) {
  isWide.value = event.matches
  if (event.matches) {
    hubsOpen.value = true
    accountsOpen.value = true
  }
}

function retryLoad() {
  reloadData()
  loadUser()
}

let wideQuery = null

onMounted(() => {
  loadData()
  loadUser()
  wideQuery = window.matchMedia('(min-width: 640px)')
  syncWide(wideQuery)
  wideQuery.addEventListener('change', syncWide)
})

onBeforeUnmount(() => {
  wideQuery?.removeEventListener('change', syncWide)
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

.home-page__section {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.home-page__disclose {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  min-height: var(--layout-touch-target);
  padding: 12px 14px;
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  border-radius: 16px;
  background: color-mix(in srgb, var(--color-bg-elevated) 94%, transparent);
  box-shadow: var(--shadow-sm);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.home-page__disclose:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

.home-page__disclose-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.home-page__disclose-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
}

.home-page__disclose-meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.home-page__disclose-chevron {
  flex-shrink: 0;
  font-size: var(--font-size-lg);
  color: var(--color-text-muted);
  transition: transform var(--duration-fast) var(--ease-out);
}

.home-page__disclose-chevron--open {
  transform: rotate(180deg);
}

.home-page__disclose-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (min-width: 640px) {
  .home-page__disclose {
    display: none;
  }
}

@media (min-width: 1024px) {
  .home-page {
    padding-top: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-page__disclose-chevron {
    transition: none;
  }
}
</style>

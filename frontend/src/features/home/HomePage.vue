<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <PagePeriodFilter v-if="!errorKey" variant="home" :title="homeTitle">
        <template v-if="!loading && !periodLoading" #prefilter>
          <HomeFlowHighlights
            :income="periodFlow.income"
            :expense="periodFlow.expense"
            :income-count="highlightScope.income.length"
            :expense-count="highlightScope.expenses.length + highlightScope.loans.length"
            :currency="displayCurrency"
            @detail="openAllDetail"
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
            mode="lifestyle"
            :show-mix-hint="budgetInsight.propertyDeficit > 0 || budgetInsight.familyOutflow > 0"
            @detail="openLifestyleDetail"
          />
          <HomeInvestmentTeaser
            v-if="familyTeaser"
            kind="family"
            :label="familyTeaser.label"
            :net="familyTeaser.net"
            :currency="displayCurrency"
            @open="openFamilyDetail"
          />
          <HomeInvestmentTeaser
            v-for="row in investmentTeasers"
            :key="row.id"
            :label="row.label"
            :net="row.net"
            :currency="displayCurrency"
            @open="openInvestmentDetail(row.id)"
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
              @open="openLoanHub('zero')"
            />
            <LoanHubSummary
              v-if="showDebtHub"
              variant="debts"
              :items="interestDebtItems"
              :period-interest="interestDebtPeriodInterest"
              :period-principal="interestDebtPeriodPrincipal"
              :currency-tab="currencyTab"
              :currency="displayCurrency"
              @open="openLoanHub('debts')"
            />
            <LoanHubSummary
              v-if="showMortgageHub"
              variant="mortgage"
              :items="mortgageItems"
              :period-interest="mortgagePeriodInterest"
              :period-principal="mortgagePeriodPrincipal"
              :currency-tab="currencyTab"
              :currency="displayCurrency"
              @open="openLoanHub('mortgage')"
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

      <AppMobileFooter v-if="!loading && !errorKey" />
    </ion-content>

    <PeriodFlowDetail
      v-model:is-open="flowDetailOpen"
      :layout="flowDetailLayout"
      :expenses="detailExpenses"
      :income="detailIncome"
      :loans="detailLoans"
      :currency-tab="currencyTab"
      :title="flowDetailTitle"
      :subtitle="flowDetailSubtitle"
      :property-deficit="lifestyleDetailDeficit"
      :property-deficit-title="lifestyleDeficitTitle"
      :family-outflow="lifestyleDetailFamily"
      :family-outflow-title="lifestyleFamilyTitle"
    />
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
import HomeInvestmentTeaser from '@/components/home/HomeInvestmentTeaser.vue'
import PeriodFlowDetail from '@/components/home/PeriodFlowDetail.vue'
import AppMobileFooter from '@/components/layout/AppMobileFooter.vue'
import LoanHubSummary from '@/components/loan/LoanHubSummary.vue'
import { useFinances } from '@/composables/useFinances'
import { isCombinedCurrencyTab, useCurrencyFilter } from '@/composables/useCurrencyFilter'
import {
  FAMILY_PLACE_KEY,
  buildBudgetInsight,
  buildHomeFlow,
  filterItemsByCurrencyTab,
  filterItemsByPlace,
  rejectItemsByPlace,
  scopeHomeItems,
} from '@/utils/homeCharts'
import { amountForCurrencyTab, partitionLoansByKind } from '@/utils/tabCharts'
import {
  buildPropiedadMap,
  filterByPropertyScope,
  filterByPropiedadId,
  PROPERTY_SCOPE,
  PROPERTY_USO_ALQUILER,
} from '@/utils/properties'
import { fetchMe } from '@/services/financeApi'
import { SM_MQ } from '@/constants/breakpoints'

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
  propiedades,
  loadData,
  reloadData,
} = useFinances()

const userName = ref('')
const hubsOpen = ref(false)
const accountsOpen = ref(false)
const flowDetailOpen = ref(false)
/** all = period total · lifestyle = budget netting · family = Ella · investment = rental teaser · loans = hub card */
const flowDetailKind = ref('all')
const loanHubVariant = ref('debts')
const selectedInvestmentId = ref(null)
const isWide = ref(
  typeof window !== 'undefined' ? window.matchMedia(SM_MQ).matches : false,
)

const propiedadMap = computed(() => buildPropiedadMap(propiedades.value))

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
  const list = (loans.value || [])
    .map((item, index) => ({ ...item, _originalIndex: item._originalIndex ?? index }))
    .filter((item) => item?.activo !== false)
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

/** Principal portion of current installment: cuota âˆ’ intereses. */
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

/** Period flow + currency; never place/group. */
const highlightScope = computed(() =>
  scopeHomeItems(filteredExpenses.value, filteredIncome.value, filteredLoans.value, {
    place: 'all',
    currencyTab: currencyTab.value,
  }),
)

/** Full period Entra/Sale â€” no personal/investment filter. */
const periodFlow = computed(() =>
  buildHomeFlow({
    expenses: highlightScope.value.expenses,
    income: highlightScope.value.income,
    loans: highlightScope.value.loans,
    currencyTab: currencyTab.value,
  }),
)

const personalExpenses = computed(() =>
  filterByPropertyScope(
    highlightScope.value.expenses,
    PROPERTY_SCOPE.PERSONAL,
    propiedadMap.value,
  ),
)
const personalIncome = computed(() =>
  filterByPropertyScope(
    highlightScope.value.income,
    PROPERTY_SCOPE.PERSONAL,
    propiedadMap.value,
  ),
)
const personalLoans = computed(() =>
  filterByPropertyScope(
    highlightScope.value.loans,
    PROPERTY_SCOPE.PERSONAL,
    propiedadMap.value,
  ),
)

const lifestyleExpenses = computed(() =>
  rejectItemsByPlace(personalExpenses.value, FAMILY_PLACE_KEY),
)
const lifestyleIncome = computed(() =>
  rejectItemsByPlace(personalIncome.value, FAMILY_PLACE_KEY),
)
const lifestyleLoans = computed(() =>
  rejectItemsByPlace(personalLoans.value, FAMILY_PLACE_KEY),
)

const familyTeaser = computed(() => {
  const expenses = filterItemsByPlace(personalExpenses.value, FAMILY_PLACE_KEY)
  const income = filterItemsByPlace(personalIncome.value, FAMILY_PLACE_KEY)
  const loans = filterItemsByPlace(personalLoans.value, FAMILY_PLACE_KEY)
  const flow = buildHomeFlow({
    expenses,
    income,
    loans,
    currencyTab: currencyTab.value,
  })
  if (flow.income <= 0 && flow.expense <= 0) return null
  return {
    label: t('home.places.ella'),
    net: flow.net,
    expenses,
    incomeItems: income,
    loans,
  }
})

const investmentExpenses = computed(() =>
  filterByPropertyScope(
    highlightScope.value.expenses,
    PROPERTY_SCOPE.INVESTMENT,
    propiedadMap.value,
  ),
)
const investmentIncome = computed(() =>
  filterByPropertyScope(
    highlightScope.value.income,
    PROPERTY_SCOPE.INVESTMENT,
    propiedadMap.value,
  ),
)
const investmentLoans = computed(() =>
  filterByPropertyScope(
    highlightScope.value.loans,
    PROPERTY_SCOPE.INVESTMENT,
    propiedadMap.value,
  ),
)

const investmentTeasers = computed(() => {
  const rentals = [...propiedadMap.value.values()].filter(
    (row) => row.uso === PROPERTY_USO_ALQUILER,
  )
  return rentals
    .map((row) => {
      const expenses = filterByPropiedadId(investmentExpenses.value, row.id)
      const income = filterByPropiedadId(investmentIncome.value, row.id)
      const loans = filterByPropiedadId(investmentLoans.value, row.id)
      const flow = buildHomeFlow({
        expenses,
        income,
        loans,
        currencyTab: currencyTab.value,
      })
      return {
        id: row.id,
        label: row.nombre,
        net: flow.net,
        income: flow.income,
        expense: flow.expense,
        expenses,
        incomeItems: income,
        loans,
      }
    })
    .filter((row) => row.income > 0 || row.expense > 0)
})

const selectedInvestment = computed(
  () => investmentTeasers.value.find((row) => row.id === selectedInvestmentId.value) || null,
)

const investmentPropertyLabel = computed(() => {
  const rentals = [...propiedadMap.value.values()].filter(
    (row) => row.uso === PROPERTY_USO_ALQUILER,
  )
  if (rentals.length === 1) return rentals[0].nombre
  if (rentals.length > 1) return t('home.budget.investment.multiName', { count: rentals.length })
  return t('home.budget.investment.fallbackName')
})

const detailExpenses = computed(() => {
  if (flowDetailKind.value === 'loans') return []
  if (flowDetailKind.value === 'investment') {
    return selectedInvestment.value?.expenses ?? investmentExpenses.value
  }
  if (flowDetailKind.value === 'family') return familyTeaser.value?.expenses ?? []
  if (flowDetailKind.value === 'lifestyle') return lifestyleExpenses.value
  return highlightScope.value.expenses
})
const detailIncome = computed(() => {
  if (flowDetailKind.value === 'loans') return []
  if (flowDetailKind.value === 'investment') {
    return selectedInvestment.value?.incomeItems ?? investmentIncome.value
  }
  if (flowDetailKind.value === 'family') return familyTeaser.value?.incomeItems ?? []
  if (flowDetailKind.value === 'lifestyle') return lifestyleIncome.value
  return highlightScope.value.income
})
const detailLoans = computed(() => {
  if (flowDetailKind.value === 'loans') {
    if (loanHubVariant.value === 'zero') return zeroRateItems.value
    if (loanHubVariant.value === 'mortgage') return mortgageItems.value
    return interestDebtItems.value
  }
  if (flowDetailKind.value === 'investment') {
    return selectedInvestment.value?.loans ?? investmentLoans.value
  }
  if (flowDetailKind.value === 'family') return familyTeaser.value?.loans ?? []
  if (flowDetailKind.value === 'lifestyle') return lifestyleLoans.value
  return highlightScope.value.loans
})

const flowDetailLayout = computed(() =>
  flowDetailKind.value === 'loans' ? 'loans' : 'flow',
)

const flowDetailTitle = computed(() => {
  if (flowDetailKind.value === 'loans') {
    if (loanHubVariant.value === 'zero') return t('loans.hub.zeroKicker')
    if (loanHubVariant.value === 'mortgage') return t('loans.hub.mortgageKicker')
    return t('loans.hub.kicker')
  }
  if (flowDetailKind.value === 'investment') {
    return selectedInvestment.value?.label || t('home.flowDetailTitleInvestment')
  }
  if (flowDetailKind.value === 'family') {
    return familyTeaser.value?.label || t('home.places.ella')
  }
  if (flowDetailKind.value === 'lifestyle') return t('home.flowDetailTitlePersonal')
  return t('home.flowDetailTitleAll')
})

const flowDetailSubtitle = computed(() => {
  if (flowDetailKind.value === 'loans') return t('home.flowDetailHintLoans')
  if (flowDetailKind.value === 'investment') return t('home.flowDetailHintInvestment')
  if (flowDetailKind.value === 'family') return t('home.flowDetailHintFamily')
  if (flowDetailKind.value === 'lifestyle') {
    if (budgetInsight.value.propertyDeficit > 0 || budgetInsight.value.familyOutflow > 0) {
      return t('home.flowDetailHintPersonalWithTopUp')
    }
    return t('home.flowDetailHintPersonal')
  }
  return t('home.flowDetailHintAll')
})

const lifestyleDetailDeficit = computed(() =>
  flowDetailKind.value === 'lifestyle' ? budgetInsight.value.propertyDeficit || 0 : 0,
)

const lifestyleDeficitTitle = computed(() =>
  t('home.flowDetailTopUpTitle', { name: investmentPropertyLabel.value }),
)

const lifestyleDetailFamily = computed(() =>
  flowDetailKind.value === 'lifestyle' ? budgetInsight.value.familyOutflow || 0 : 0,
)

const lifestyleFamilyTitle = computed(() =>
  t('home.flowDetailFamilyTitle', { name: t('home.places.ella') }),
)

function openAllDetail() {
  flowDetailKind.value = 'all'
  flowDetailOpen.value = true
}

function openLifestyleDetail() {
  flowDetailKind.value = 'lifestyle'
  flowDetailOpen.value = true
}

function openFamilyDetail() {
  flowDetailKind.value = 'family'
  flowDetailOpen.value = true
}

function openInvestmentDetail(propiedadId) {
  selectedInvestmentId.value = propiedadId || null
  flowDetailKind.value = 'investment'
  flowDetailOpen.value = true
}

function openLoanHub(variant) {
  loanHubVariant.value = variant
  flowDetailKind.value = 'loans'
  flowDetailOpen.value = true
}

/** Lifestyle budget: nets rental properties so % stay accurate. Loan hubs below stay unfiltered. */
const budgetInsight = computed(() =>
  buildBudgetInsight({
    expenses: highlightScope.value.expenses,
    income: highlightScope.value.income,
    loans: highlightScope.value.loans,
    propiedades: propiedades.value,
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
  wideQuery = window.matchMedia(SM_MQ)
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
  gap: var(--space-3);
  padding-top: var(--space-6);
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
  gap: var(--layout-stack);
}

.home-page__disclose {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  box-sizing: border-box;
  min-height: var(--layout-touch-target);
  padding: var(--space-3) var(--layout-card-padding);
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  border-radius: var(--layout-card-radius);
  background:
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--color-primary-muted) 40%, var(--color-bg-elevated)),
      var(--color-bg-elevated)
    );
  box-shadow: var(--shadow-sm);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    transform var(--duration-normal) var(--ease-out),
    background var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out);
}

.home-page__disclose:active {
  transform: scale(0.985);
  background: var(--color-bg-elevated);
}

@media (hover: hover) and (pointer: fine) {
  .home-page__disclose:hover {
    transform: translateY(-1px);
    border-color: color-mix(in srgb, var(--color-primary) 22%, var(--color-border));
    box-shadow: var(--shadow-md);
  }
}

.home-page__disclose:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

.home-page__disclose[aria-expanded='true'] {
  border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border-subtle));
  background: var(--color-bg-elevated);
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--color-primary) 12%, transparent),
    var(--shadow-sm);
}

.home-page__disclose-copy {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.home-page__disclose-label {
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
}

.home-page__disclose-meta {
  font-size: var(--font-size-meta);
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
  gap: var(--layout-stack);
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
  .home-page__disclose,
  .home-page__disclose-chevron {
    transition: none;
  }

  .home-page__disclose:active,
  .home-page__disclose:hover {
    transform: none;
  }
}
</style>

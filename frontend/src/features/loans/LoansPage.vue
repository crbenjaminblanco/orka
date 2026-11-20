<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <PagePeriodFilter :title="t('nav.loans')" />
      <LoadingState v-if="loading || periodLoading" />
      <div v-else class="loans-page page-container">
        <section class="loans-page__period" :aria-label="t('loans.periodScope')">
          <header class="loans-page__scope-head">
            <div class="loans-page__scope-copy">
              <p class="loans-page__scope-kicker">{{ t('loans.periodScope') }}</p>
              <h2 class="loans-page__scope-title">{{ t('loans.periodTitle') }}</h2>
            </div>
          </header>

          <ChartModeFilter
            v-if="viewItems.length"
            v-model="loanScope"
            class="loans-page__chips"
            :modes="loanScopeModes"
            :aria-label="t('charts.loan.scopeLabel')"
          />

          <TabChartPanel
            v-if="scopedItems.length"
            type="loan"
            :items="scopedItems"
            :currency-tab="currencyTab"
            :display-currency="displayCurrency"
            :empty-message="viewEmptyLabel"
          />

          <div class="loans-page__list">
            <header v-if="scopedItems.length" class="loans-page__list-head">
              <h3 class="loans-page__list-title">{{ t('loans.listLabel') }}</h3>
              <span class="loans-page__list-count font-mono-amount">{{ scopedItems.length }}</span>
            </header>
            <TransactionList
              :items="scopedItems"
              :empty-message="viewEmptyLabel"
              transaction-type="loan"
              route-type="loans"
            />
          </div>
        </section>
      </div>
      <AppMobileFooter v-if="!loading && !periodLoading" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { IonPage, IonContent } from '@ionic/vue'
import PagePeriodFilter from '@/components/layout/PagePeriodFilter.vue'
import AppMobileFooter from '@/components/layout/AppMobileFooter.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import TransactionList from '@/components/transaction/TransactionList.vue'
import TabChartPanel from '@/components/charts/TabChartPanel.vue'
import ChartModeFilter from '@/components/charts/ChartModeFilter.vue'
import { useFinances } from '@/composables/useFinances'
import {
  useCurrencyFilter,
  useCurrencyScopedItems,
} from '@/composables/useCurrencyFilter'
import { filterByLoanScope, LOAN_SCOPE } from '@/utils/properties'

const { t } = useI18n()
const route = useRoute()
const { filteredLoans, loading, periodLoading, loadData } = useFinances()
const { displayCurrency, currencyTab } = useCurrencyFilter()
const { viewItems, viewEmptyLabel } = useCurrencyScopedItems(
  () => filteredLoans.value,
)

function scopeFromQuery(value) {
  if (value === LOAN_SCOPE.MORTGAGE || value === LOAN_SCOPE.OTHER) return value
  return LOAN_SCOPE.ALL
}

const loanScope = ref(scopeFromQuery(route.query.scope))
const loanScopeModes = computed(() => [
  { id: LOAN_SCOPE.ALL, label: t('charts.loan.scope.all') },
  { id: LOAN_SCOPE.MORTGAGE, label: t('charts.loan.scope.mortgage') },
  { id: LOAN_SCOPE.OTHER, label: t('charts.loan.scope.other') },
])

const scopedItems = computed(() =>
  filterByLoanScope(viewItems.value, loanScope.value),
)

onMounted(loadData)
</script>

<style scoped>
.loans-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 6px;
  padding-bottom: 8px;
}

.loans-page__period {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.loans-page__scope-head {
  margin: 0 2px;
}

.loans-page__scope-kicker {
  margin: 0 0 2px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-loan);
}

.loans-page__scope-title {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.loans-page__chips {
  margin: 0 2px;
}

.loans-page__list-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin: 2px 2px 8px;
}

.loans-page__list-title {
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.loans-page__list-count {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.loans-page__list :deep(.transaction-list) {
  padding-top: 0;
}

.loans-page__list :deep(.list-organize) {
  margin-bottom: 12px;
  border-color: color-mix(in srgb, var(--color-loan) 14%, var(--color-border));
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--color-loan-muted) 45%, var(--color-bg-muted)) 0%,
      var(--color-bg-muted) 70%
    );
  box-shadow:
    0 6px 16px color-mix(in srgb, var(--color-loan) 8%, transparent),
    inset 0 1px 0 color-mix(in srgb, #ffffff 40%, transparent);
}

.loans-page__list :deep(.transaction-list__card) {
  border-color: color-mix(in srgb, var(--color-loan) 14%, var(--color-border));
  background:
    radial-gradient(
      ellipse 90% 70% at 100% 0%,
      color-mix(in srgb, var(--color-loan) 12%, transparent),
      transparent 55%
    ),
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-loan-muted) 32%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 32%
    );
  box-shadow:
    0 8px 22px color-mix(in srgb, var(--color-loan) 10%, transparent),
    var(--shadow-sm);
}

@media (min-width: 1024px) {
  .loans-page {
    padding-top: 14px;
    gap: 14px;
  }
}
</style>

<template>
  <ion-page>
    <PageToolbar :title="t('home.title')" />

    <ion-content :fullscreen="true">
      <PagePeriodFilter />
      <LoadingState v-if="loading" />
      <div v-else-if="errorKey" class="home-page__error page-container">
        <EmptyState :message="t(errorKey)" />
        <p class="home-page__error-hint">{{ t('common.loadErrorHint') }}</p>
        <ion-button fill="outline" @click="retryLoad">{{ t('common.retry') }}</ion-button>
      </div>

      <div v-else class="home-page page-container">
        <section class="home-page__accounts">
          <header class="home-page__hero home-page__hero--accounts">
            <p class="home-page__eyebrow">Orka</p>
            <p class="home-page__greeting">{{ t('accounts.title') }}</p>
          </header>
          <AccountsPanel :accounts="accounts" />
        </section>

        <div class="home-page__dashboard">
          <header class="home-page__hero home-page__hero--dash">
            <p class="home-page__greeting">{{ t('home.title') }}</p>
            <p class="home-page__tagline">{{ t('home.balanceByCurrency') }}</p>
          </header>

          <section class="home-page__summary">
            <SummaryCard
              :title="t('home.expenses')"
              :subtitle="t('home.movements', { count: totalExpenses })"
              :icon="trendingDownOutline"
              variant="expense"
            />
            <SummaryCard
              :title="t('home.income')"
              :subtitle="t('home.movements', { count: totalIncome })"
              :icon="trendingUpOutline"
              variant="income"
            />
            <SummaryCard
              :title="t('home.loans')"
              :subtitle="t('home.movements', { count: totalLoans })"
              :icon="walletOutline"
              variant="loan"
            />
          </section>

          <section class="home-page__balance">
            <h2 class="home-page__section-title">{{ t('home.balanceByCurrency') }}</h2>
            <EmptyState
              v-if="periodHasNoMovements"
              :message="periodEmptyLabel"
              :icon="calendarOutline"
            />
            <template v-else>
              <BalanceCard
                v-for="(entry, currency) in balanceByCurrency"
                :key="currency"
                :currency="currency"
                :total="entry.total"
                :breakdown="entry.breakdown"
              />
            </template>
          </section>
        </div>

        <section class="home-page__about">
          <article class="home-page__about-card">
            <h3 class="home-page__about-title">{{ t('home.aboutTitle') }}</h3>
            <p class="home-page__about-text">{{ t('home.aboutText') }}</p>
          </article>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonPage, IonContent, IonButton } from '@ionic/vue'
import {
  trendingDownOutline,
  trendingUpOutline,
  walletOutline,
  calendarOutline,
} from 'ionicons/icons'
import PageToolbar from '@/components/layout/PageToolbar.vue'
import PagePeriodFilter from '@/components/layout/PagePeriodFilter.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SummaryCard from '@/components/home/SummaryCard.vue'
import BalanceCard from '@/components/home/BalanceCard.vue'
import AccountsPanel from '@/components/home/AccountsPanel.vue'
import { useFinances } from '@/composables/useFinances'
import { usePeriodEmptyLabel } from '@/composables/usePeriodFilter'

const { t } = useI18n()
const periodEmptyLabel = usePeriodEmptyLabel()
const {
  loading,
  periodLoading,
  errorKey,
  totalExpenses,
  totalIncome,
  totalLoans,
  balanceByCurrency,
  accounts,
  loadData,
  reloadData,
} = useFinances()

const periodHasNoMovements = computed(
  () => !periodLoading.value && totalExpenses.value + totalIncome.value + totalLoans.value === 0,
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

.home-page__hero {
  padding: 8px 0 16px;
  animation: home-rise var(--duration-normal) var(--ease-out);
}

.home-page__eyebrow {
  margin: 0 0 6px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-accent);
}

.home-page__greeting {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  margin: 0;
}

.home-page__tagline {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 6px 0 0;
}

.home-page__dashboard {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.home-page__summary {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--layout-gap);
}

@media (min-width: 640px) {
  .home-page__summary {
    grid-template-columns: repeat(3, 1fr);
  }
}

.home-page__section-title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin: 0 0 12px;
}

.home-page__balance {
  display: flex;
  flex-direction: column;
}

.home-page__accounts {
  min-width: 0;
}

.home-page__hero--accounts {
  padding-top: 12px;
}

.home-page__about-card {
  background:
    linear-gradient(160deg, color-mix(in srgb, var(--color-accent) 12%, white), var(--color-bg-elevated) 45%),
    var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 20px 22px;
}

.home-page__about-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  margin: 0 0 8px;
  color: var(--color-text);
}

.home-page__about-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-normal);
  margin: 0;
}

@media (min-width: 1024px) {
  .home-page {
    padding-top: 8px;
  }

  .home-page__greeting {
    font-size: var(--font-size-3xl);
  }

  .home-page__dashboard {
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    grid-template-areas:
      'hero hero'
      'summary balance';
    gap: 24px 28px;
    align-items: start;
  }

  .home-page__hero--dash {
    grid-area: hero;
    padding: 0 0 4px;
  }

  .home-page__summary {
    grid-area: summary;
    grid-template-columns: 1fr;
  }

  .home-page__balance {
    grid-area: balance;
    background: color-mix(in srgb, var(--color-bg-elevated) 70%, transparent);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    padding: 20px;
    box-shadow: var(--shadow-sm);
    backdrop-filter: blur(8px);
  }

  .home-page__balance :deep(.balance-card) {
    margin-bottom: 12px;
  }

  .home-page__balance :deep(.balance-card:last-child) {
    margin-bottom: 0;
  }

  .home-page__about-card {
    max-width: 40rem;
  }
}

@media (min-width: 1280px) {
  .home-page__summary {
    grid-template-columns: 1fr;
    gap: 14px;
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

<template>
  <ion-page>
    <ion-header class="detail-header">
      <ion-toolbar class="detail-header__bar">
        <ion-buttons slot="start">
          <ion-back-button :default-href="backHref" text="" />
        </ion-buttons>
        <ion-title class="detail-header__title">{{ t('detail.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true">
      <div v-if="item" class="detail-page page-container page-container--narrow">
        <header class="detail-page__desktop-nav">
          <button type="button" class="detail-page__back" @click="goBack">
            <ion-icon :icon="arrowBackOutline" aria-hidden="true" />
            <span>{{ t('common.back') }}</span>
          </button>
          <p class="detail-page__desktop-kicker">{{ t('detail.title') }}</p>
        </header>

        <article class="detail-page__hero">
          <span class="detail-page__type">{{ t(`detail.types.${type}`) }}</span>
          <h1 class="detail-page__category">{{ heroTitle }}</h1>
          <AmountDisplay
            :amount="heroAmount"
            :currency="item.tipo_moneda"
            :type="amountType"
            :crc-amount="heroCrcAmount"
            large
          />
          <p
            v-if="isLoan && Number.isFinite(Number(item.porcentaje_interes_anual))"
            class="detail-page__rate font-mono-amount"
            :class="{ 'detail-page__rate--zero': Number(item.porcentaje_interes_anual) <= 0 }"
          >
            {{ loanRateLabel }}
          </p>
          <p v-if="isLoan && item.saldo_pendiente != null" class="detail-page__hero-sub">
            {{ t('detail.installmentAmount') }}:
            {{ formatAmount(item.monto, item.tipo_moneda) }}
          </p>

          <div v-if="loanCreditProgress" class="detail-page__credit">
            <div
              class="detail-page__credit-ring"
              role="img"
              :aria-label="t('charts.loan.progressAria', {
                label: heroTitle,
                pct: Math.round(loanCreditProgress.paidPct),
              })"
            >
              <svg class="detail-page__credit-svg" viewBox="0 0 120 120">
                <circle
                  class="detail-page__credit-track-ring"
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke-width="10"
                />
                <circle
                  class="detail-page__credit-arc"
                  :class="`detail-page__credit-arc--${loanCreditProgress.tone}`"
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke-width="10"
                  stroke-linecap="round"
                  :stroke-dasharray="loanCreditDash"
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <div class="detail-page__credit-ring-center">
                <span class="detail-page__credit-ring-pct font-mono-amount">
                  {{ Math.round(loanCreditProgress.paidPct) }}%
                </span>
                <span class="detail-page__credit-ring-label">{{ t('loans.hub.paid') }}</span>
              </div>
            </div>
            <div class="detail-page__credit-copy">
              <p class="detail-page__credit-label">{{ t('detail.creditProgress') }}</p>
              <p class="detail-page__credit-meta">
                {{ t('charts.loan.paidOfCredit', {
                  paid: formatAmount(loanCreditProgress.paid, loanCreditProgress.currency),
                  credit: formatAmount(loanCreditProgress.credit, loanCreditProgress.currency),
                }) }}
              </p>
            </div>
          </div>

          <p v-if="isLoan && item.fecha_fin" class="detail-page__hero-sub">
            {{ t('detail.lastInstallment') }}:
            {{ formatDate(item.fecha_fin) }}
          </p>
        </article>

        <div class="detail-page__grid">
          <section class="detail-page__section">
            <h2 class="detail-page__section-title">{{ t('detail.summary') }}</h2>
            <dl class="detail-page__fields">
              <div v-for="field in baseFields" :key="field.key" class="detail-page__field">
                <dt class="detail-page__label">{{ field.label }}</dt>
                <dd class="detail-page__value">{{ field.value }}</dd>
              </div>
            </dl>
          </section>

          <section v-if="type === 'loans'" class="detail-page__section">
            <h2 class="detail-page__section-title">{{ t('detail.loanSection') }}</h2>
            <dl class="detail-page__fields">
              <div v-for="field in loanFields" :key="field.key" class="detail-page__field">
                <dt class="detail-page__label">{{ field.label }}</dt>
                <dd class="detail-page__value font-mono-amount">{{ field.value }}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <div v-else class="detail-page page-container page-container--narrow">
        <EmptyState :message="t('common.notFound')" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonIcon,
} from '@ionic/vue'
import { arrowBackOutline } from 'ionicons/icons'
import AmountDisplay from '@/components/ui/AmountDisplay.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { getItemByTypeAndIndex, useFinances } from '@/composables/useFinances'
import { formatAmount, formatDate, formatPercent, formatRecurrenceFrequency } from '@/utils/format'
import { formatAccountName } from '@/utils/accounts'
import { isExpensePriority, resolveExpenseTitle, resolveLoanTitle } from '@/utils/transactionTitle'
import {
  categoryGroupLabelKey,
  categoryLabelKey,
  resolveCategoryMeta,
} from '@/utils/expenseTaxonomy'
import { loanProgressForItem } from '@/utils/tabCharts'

const route = useRoute()
const router = useRouter()
const { t, te } = useI18n()
const { loadData } = useFinances()

const type = computed(() => route.params.type)
const item = computed(() => getItemByTypeAndIndex(type.value, route.params.index))
const isLoan = computed(() => type.value === 'loans')

const backHref = computed(() => {
  const map = {
    expenses: '/tabs/expenses',
    income: '/tabs/income',
    loans: '/tabs/loans',
  }
  return map[type.value] || '/tabs/home'
})

const amountType = computed(() => {
  if (type.value === 'income') return 'income'
  if (type.value === 'loans') return 'loan'
  return 'expense'
})

const heroTitle = computed(() => {
  if (!item.value) return ''
  if (isLoan.value) return resolveLoanTitle(item.value)
  if (type.value === 'expenses') {
    return resolveExpenseTitle(item.value)
  }
  return item.value.categoria
})

const loanRateLabel = computed(() => {
  if (!item.value) return ''
  const rate = Number(item.value.porcentaje_interes_anual)
  if (!Number.isFinite(rate) || rate <= 0) return t('transaction.zeroRate')
  return t('transaction.annualRate', { rate: formatPercent(rate) })
})

const loanCreditProgress = computed(() => {
  if (!isLoan.value || !item.value) return null
  const currency = item.value.tipo_moneda || 'CRC'
  return loanProgressForItem(item.value, { currencyTab: currency })
})

const loanCreditDash = computed(() => {
  const pct = loanCreditProgress.value?.paidPct || 0
  const circumference = 2 * Math.PI * 46
  const len = (pct / 100) * circumference
  return `${len} ${circumference - len}`
})

const heroAmount = computed(() => {
  if (!item.value) return 0
  if (isLoan.value && item.value.saldo_pendiente != null) return item.value.saldo_pendiente
  return item.value.monto
})

const heroCrcAmount = computed(() => {
  if (!item.value) return null
  if (isLoan.value && item.value.saldo_pendiente_crc != null) {
    return item.value.saldo_pendiente_crc
  }
  return item.value.monto_crc ?? null
})

const baseFields = computed(() => {
  if (!item.value) return []
  const i = item.value
  const fields = [
    { key: 'account', label: t('detail.account'), value: formatAccountName(i.cuenta, t) },
    { key: 'currency', label: t('detail.currency'), value: i.tipo_moneda },
  ]

  if (type.value === 'expenses') {
    const meta = resolveCategoryMeta(i.categoria)
    const groupKey = categoryGroupLabelKey(meta.group)
    const itemKey = categoryLabelKey(meta.key)
    fields.push({
      key: 'categoryGroup',
      label: t('detail.categoryGroup'),
      value: te(groupKey) ? t(groupKey) : meta.group,
    })
    fields.push({
      key: 'category',
      label: t('detail.category'),
      value: te(itemKey) ? t(itemKey) : i.categoria || t('common.none'),
    })
    if (isExpensePriority(i.prioridad)) {
      fields.push({
        key: 'priority',
        label: t('detail.priority'),
        value: t(`transaction.priority.${i.prioridad}`),
      })
    }
    fields.push({
      key: 'label',
      label: t('detail.label'),
      value: i.label || t('common.none'),
    })
  } else {
    fields.push({
      key: 'label',
      label: t('detail.label'),
      value: i.label || t('common.none'),
    })
  }

  fields.push(
    { key: 'note', label: t('detail.note'), value: i.nota || t('common.none') },
    { key: 'issue', label: t('detail.issueDate'), value: formatDate(i.fecha_emision) },
    { key: 'payment', label: t('detail.paymentDate'), value: formatDate(i.fecha_pago) },
    { key: 'due', label: t('detail.dueDate'), value: formatDate(i.fecha_limite) },
    { key: 'recurring', label: t('detail.recurring'), value: i.es_recurrente ? t('common.yes') : t('common.no') },
  )

  if (i.es_recurrente) {
    fields.push({
      key: 'freq',
      label: t('detail.frequency'),
      value: formatRecurrenceFrequency(
        i.frecuencia_recurrencia,
        t,
        i.intervalo_recurrencia ?? 1,
      ),
    })
  }

  fields.push({
    key: 'active',
    label: t('detail.active'),
    value: i.activo ? t('common.yes') : t('common.no'),
  })

  return fields
})

const loanFields = computed(() => {
  if (!item.value || type.value !== 'loans') return []
  const i = item.value
  const fields = []

  if (i.origen) {
    fields.push({ key: 'origin', label: t('detail.origin'), value: i.origen })
  }
  if (i.monto_credito != null) {
    fields.push({
      key: 'credit',
      label: t('detail.creditAmount'),
      value: formatAmount(i.monto_credito, i.tipo_moneda),
    })
  }
  if (i.saldo_pendiente != null) {
    fields.push({
      key: 'balance',
      label: t('detail.outstandingBalance'),
      value: formatAmount(i.saldo_pendiente, i.tipo_moneda),
    })
  }
  fields.push({
    key: 'installment',
    label: t('detail.installmentAmount'),
    value: formatAmount(i.monto, i.tipo_moneda),
  })
  if (i.cuotas_totales != null) {
    fields.push({
      key: 'totalInstallments',
      label: t('detail.totalInstallments'),
      value: String(i.cuotas_totales),
    })
  }
  if (i.cuota_numero != null && i.cuotas_totales != null) {
    fields.push({
      key: 'progress',
      label: t('detail.installmentProgress'),
      value: `${i.cuota_numero} / ${i.cuotas_totales}`,
    })
  }
  if (i.fecha_inicio) {
    fields.push({
      key: 'start',
      label: t('detail.startDate'),
      value: formatDate(i.fecha_inicio),
    })
  }
  if (i.fecha_fin) {
    fields.push({
      key: 'end',
      label: t('detail.lastInstallment'),
      value: formatDate(i.fecha_fin),
    })
  }
  if (i.fecha_ultima_cuota) {
    fields.push({
      key: 'lastCharge',
      label: t('detail.lastCharge'),
      value: formatDate(i.fecha_ultima_cuota),
    })
  }
  fields.push(
    {
      key: 'rate',
      label: t('detail.annualInterest'),
      value: Number(i.porcentaje_interes_anual) <= 0
        ? t('transaction.zeroRate')
        : t('transaction.annualRate', { rate: formatPercent(i.porcentaje_interes_anual) }),
    },
    {
      key: 'advance',
      label: t('detail.advanceInterest'),
      value: `${formatPercent(i.porcentaje_interes_adelanto_cuota)}%`,
    },
  )
  if (i.monto_seguro) {
    fields.push({
      key: 'insurance',
      label: t('detail.insurance'),
      value: `${i.monto_seguro.valor}${i.monto_seguro.es_porcentual ? '%' : ` ${i.tipo_moneda}`}`,
    })
  }
  return fields
})

function goBack() {
  if (window.history.length > 1) {
    router.back()
    return
  }
  router.replace(backHref.value)
}

onMounted(loadData)
</script>

<style scoped>
/* Mobile sticky header — not .page-toolbar (that class is hidden on desktop) */
.detail-header__bar {
  --padding-start: var(--layout-page-padding-x);
  --padding-end: 4px;
  --min-height: var(--layout-header-height);
}

.detail-header__title {
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-lg);
  letter-spacing: var(--letter-spacing-tight);
  padding-inline: 0;
}

.detail-header__actions {
  margin-inline-end: 0;
}

.detail-page {
  box-sizing: border-box;
  padding-top: 16px;
  padding-bottom: var(--layout-page-padding-bottom);
}

.detail-page__desktop-nav {
  display: none;
}

.detail-page__hero {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  padding: 24px;
  margin-bottom: 16px;
  text-align: center;
}

.detail-page__type {
  display: inline-block;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-primary);
  margin-bottom: 8px;
}

.detail-page__category {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin: 0 0 12px;
  letter-spacing: var(--letter-spacing-tight);
  overflow-wrap: anywhere;
  word-break: break-word;
}

.detail-page__hero-sub {
  margin: 10px 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.detail-page__rate {
  margin: 10px 0 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-warning);
}

.detail-page__rate--zero {
  color: var(--color-income);
}

.detail-page__progress {
  margin-top: 4px;
}

.detail-page__credit {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--color-border-subtle);
  display: flex;
  align-items: center;
  gap: 16px;
  max-width: 24rem;
  margin-inline: auto;
  text-align: left;
  width: 100%;
}

.detail-page__credit-ring {
  position: relative;
  width: 5.5rem;
  flex-shrink: 0;
  aspect-ratio: 1;
}

.detail-page__credit-svg {
  width: 100%;
  height: 100%;
}

.detail-page__credit-track-ring {
  stroke: var(--color-bg-inset);
}

.detail-page__credit-arc {
  stroke: var(--color-loan);
  transition: stroke-dasharray var(--duration-normal) var(--ease-out);
}

.detail-page__credit-arc--mortgage {
  stroke: var(--color-primary);
}

.detail-page__credit-arc--zero {
  stroke: var(--color-income);
}

.detail-page__credit-arc--extra {
  stroke: var(--color-warning);
}

.detail-page__credit-ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
}

.detail-page__credit-ring-pct {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  line-height: 1;
}

.detail-page__credit-ring-label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.detail-page__credit-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-page__credit-label {
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.detail-page__credit-track {
  height: 8px;
  border-radius: var(--radius-full);
  background: var(--color-bg-inset);
  overflow: hidden;
}

.detail-page__credit-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    var(--color-loan),
    color-mix(in srgb, var(--color-primary) 55%, var(--color-loan))
  );
  min-width: 0;
  transition: width var(--duration-normal) var(--ease-out);
}

.detail-page__credit-fill--mortgage {
  background: linear-gradient(90deg, var(--color-primary), var(--color-accent));
}

.detail-page__credit-fill--zero {
  background: linear-gradient(90deg, var(--color-income), var(--color-accent));
}

.detail-page__credit-fill--extra {
  background: linear-gradient(90deg, var(--color-loan), var(--color-warning));
}

@media (prefers-reduced-motion: reduce) {
  .detail-page__credit-fill,
  .detail-page__credit-arc {
    transition: none;
  }
}

.detail-page__credit-meta {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.35;
}

.detail-page__grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-page__section {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 4px 0;
  min-width: 0;
}

.detail-page__section-title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  padding: 16px 16px 8px;
  margin: 0;
}

.detail-page__fields {
  margin: 0;
}

.detail-page__field {
  display: grid;
  grid-template-columns: minmax(7rem, 40%) minmax(0, 1fr);
  gap: 12px 16px;
  align-items: baseline;
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border-subtle);
}

.detail-page__field:last-child {
  border-bottom: none;
}

.detail-page__label {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
  min-width: 0;
}

.detail-page__value {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin: 0;
  text-align: right;
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}

@media (min-width: 1024px) {
  .detail-header {
    display: none;
  }

  .detail-page {
    padding-top: 28px;
  }

  .detail-page__desktop-nav {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 20px;
  }

  .detail-page__back {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    padding: 0;
    border: none;
    background: transparent;
    color: var(--color-primary);
    font: inherit;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    cursor: pointer;
  }

  .detail-page__back:hover {
    color: var(--color-primary-hover);
  }

  .detail-page__desktop-kicker {
    margin: 0;
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-bold);
    letter-spacing: var(--letter-spacing-tight);
    color: var(--color-text);
    line-height: var(--line-height-tight);
  }

  .detail-page__hero {
    padding: 28px 32px;
    border-radius: var(--radius-xl);
    margin-bottom: 20px;
  }

  .detail-page__category {
    font-size: var(--font-size-xl);
  }

  .detail-page__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
    align-items: start;
  }

  .detail-page__grid > .detail-page__section:only-child {
    grid-column: 1 / -1;
  }

  .detail-page__section {
    border-radius: var(--radius-lg);
  }

  .detail-page__field {
    grid-template-columns: minmax(8rem, 38%) minmax(0, 1fr);
    padding: 14px 20px;
  }
}

@media (min-width: 1024px) and (max-width: 1100px) {
  .detail-page__grid {
    grid-template-columns: 1fr;
  }
}
</style>

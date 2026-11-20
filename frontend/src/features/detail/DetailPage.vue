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
          <p v-if="isLoan && item.saldo_pendiente != null && Number(item.monto) > 0" class="detail-page__hero-sub font-mono-amount">
            {{ formatAmountCompact(item.monto, item.tipo_moneda) }}
          </p>

          <div v-if="loanCreditProgress" class="detail-page__credit">
            <div class="detail-page__credit-ring">
              <OrkaDoughnut
                :segments="loanCreditSegments"
                :center-text="`${Math.round(loanCreditProgress.paidPct)}%`"
                :aria-label="t('charts.loan.progressAria', {
                  label: heroTitle,
                  pct: Math.round(loanCreditProgress.paidPct),
                })"
                :currency="loanCreditProgress.currency"
                cutout="72%"
              />
            </div>
            <div class="detail-page__credit-copy">
              <p class="detail-page__credit-label">{{ t('detail.creditProgress') }}</p>
              <p class="detail-page__credit-meta font-mono-amount">
                {{ formatAmountCompact(loanCreditProgress.balance, loanCreditProgress.currency) }}
                <span class="detail-page__credit-of">/</span>
                {{ formatAmountCompact(loanCreditProgress.credit, loanCreditProgress.currency) }}
              </p>
            </div>
          </div>

          <LoanProgress
            v-if="hasLoanInstallmentProgress"
            class="detail-page__loan-progress"
            variant="hero"
            :current="item.cuota_numero"
            :total="item.cuotas_totales"
            :show-percent="true"
          />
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
import LoanProgress from '@/components/loan/LoanProgress.vue'
import OrkaDoughnut from '@/components/charts/OrkaDoughnut.vue'
import { getItemByTypeAndIndex, useFinances } from '@/composables/useFinances'
import { useChartPalette, toneColor, withAlpha } from '@/composables/useChartPalette'
import { formatAmountCompact, formatDate, formatPercent, formatRecurrenceFrequency } from '@/utils/format'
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
const palette = useChartPalette()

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

const hasLoanInstallmentProgress = computed(
  () =>
    isLoan.value &&
    item.value &&
    Number.isFinite(Number(item.value.cuota_numero)) &&
    Number.isFinite(Number(item.value.cuotas_totales)) &&
    Number(item.value.cuotas_totales) > 0,
)

const loanCreditSegments = computed(() => {
  const progress = loanCreditProgress.value
  if (!progress) return []
  const accent = toneColor(progress.tone, palette.value)
  const segs = []
  if (progress.paid > 0) {
    segs.push({ label: t('loans.hub.paid'), value: progress.paid, color: accent })
  }
  if (progress.balance > 0) {
    segs.push({
      label: t('loans.hub.remaining'),
      value: progress.balance,
      color: withAlpha(accent, 0.2),
    })
  }
  if (!segs.length) {
    segs.push({
      label: t('loans.hub.remaining'),
      value: 1,
      color: withAlpha(accent, 0.2),
    })
  }
  return segs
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

  if (i.pago_unico != null) {
    fields.push({
      key: 'singlePay',
      label: t('detail.singlePay'),
      value: i.pago_unico ? t('common.yes') : t('common.no'),
    })
  }

  if (i.dias_laborales_count != null && i.monto_dia != null) {
    fields.push({
      key: 'workdays',
      label: t('detail.workdays'),
      value: t('detail.workdaysValue', {
        days: i.dias_laborales_count,
        amount: formatAmountCompact(i.monto_dia, i.tipo_moneda),
      }),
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
      value: formatAmountCompact(i.monto_credito, i.tipo_moneda),
    })
  }
  if (i.saldo_pendiente != null) {
    fields.push({
      key: 'balance',
      label: t('detail.outstandingBalance'),
      value: formatAmountCompact(i.saldo_pendiente, i.tipo_moneda),
    })
  }
  fields.push({
    key: 'installment',
    label: t('detail.installmentAmount'),
    value: formatAmountCompact(i.monto, i.tipo_moneda),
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
  if (i.fecha_limite_ultima) {
    fields.push({
      key: 'lastChargeDue',
      label: t('detail.lastChargeDue'),
      value: formatDate(i.fecha_limite_ultima),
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
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background:
    radial-gradient(
      ellipse 90% 70% at 50% 0%,
      color-mix(in srgb, var(--color-primary) 14%, transparent),
      transparent 58%
    ),
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-primary-muted) 45%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 55%
    );
  border: 1px solid color-mix(in srgb, var(--color-primary) 14%, var(--color-border));
  border-radius: var(--layout-card-radius);
  box-shadow:
    0 12px 28px color-mix(in srgb, var(--color-primary) 10%, transparent),
    var(--shadow-md);
  padding: 24px;
  margin-bottom: 16px;
  text-align: center;
}

.detail-page__hero::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 50%, transparent);
  opacity: 0.5;
}

.detail-page__type {
  position: relative;
  z-index: 1;
  display: inline-block;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-primary);
  margin-bottom: 8px;
  padding: 4px 10px;
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--color-primary-muted) 75%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-primary) 16%, transparent);
}

.detail-page__category {
  position: relative;
  z-index: 1;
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

.detail-page__credit-meta {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.35;
}

.detail-page__credit-of {
  margin-inline: var(--space-1);
  color: var(--color-text-muted);
}

.detail-page__loan-progress {
  width: 100%;
  margin-top: 4px;
}

.detail-page__grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-page__section {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background:
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-primary-muted) 32%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 48%
    );
  border: 1px solid color-mix(in srgb, var(--color-primary) 12%, var(--color-border));
  border-radius: var(--layout-card-radius);
  box-shadow:
    0 8px 20px color-mix(in srgb, var(--color-primary) 7%, transparent),
    var(--shadow-sm);
  padding: 4px 0;
  min-width: 0;
}

.detail-page__section::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 45%, transparent);
  opacity: 0.4;
}

.detail-page__section-title {
  position: relative;
  z-index: 1;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  padding: 16px 16px 8px;
  margin: 0;
}

.detail-page__fields {
  position: relative;
  z-index: 1;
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
    padding: 8px 14px;
    border: 1px solid color-mix(in srgb, var(--color-primary) 16%, var(--color-border-subtle));
    border-radius: var(--radius-full);
    background:
      linear-gradient(
        155deg,
        color-mix(in srgb, var(--color-primary-muted) 55%, var(--color-bg-elevated)) 0%,
        var(--color-bg-elevated) 70%
      );
    box-shadow:
      0 6px 14px color-mix(in srgb, var(--color-primary) 8%, transparent),
      var(--shadow-sm);
    color: var(--color-primary);
    font: inherit;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    cursor: pointer;
    transition:
      transform var(--duration-fast) var(--ease-out),
      border-color var(--duration-fast) var(--ease-out),
      box-shadow var(--duration-fast) var(--ease-out);
  }

  .detail-page__back:hover {
    color: var(--color-primary-hover);
    transform: translateY(-1px);
    border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
    box-shadow:
      0 10px 20px color-mix(in srgb, var(--color-primary) 12%, transparent),
      var(--shadow-md);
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
}

/* Two-column fields only when there is real width (mobile-first) */
@media (min-width: 1280px) {
  .detail-page__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);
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
    padding: var(--space-3) var(--space-5);
  }
}
</style>

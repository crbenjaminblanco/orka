<template>
  <button
    type="button"
    class="transaction-item"
    :class="{ 'transaction-item--loan': isLoan }"
    @click="$emit('select')"
  >
    <IconBadge
      :type="transactionType"
      :category="isExpense ? item.categoria : null"
      class="transaction-item__badge"
    />

    <div class="transaction-item__main">
      <div class="transaction-item__copy">
        <div class="transaction-item__title-row">
          <h3 class="transaction-item__title">{{ title }}</h3>
          <span
            v-if="showLoanRateLine"
            class="transaction-item__rate-pill font-mono-amount"
            :class="{ 'transaction-item__rate-pill--zero': isZeroRate }"
          >
            {{ ratePillLabel }}
          </span>
        </div>
        <p v-if="metaLine" class="transaction-item__meta">{{ metaLine }}</p>

        <div v-if="loanCreditProgress" class="transaction-item__loan-bar">
          <div
            class="transaction-item__loan-track"
            role="progressbar"
            :aria-valuenow="Math.round(loanCreditProgress.paidPct)"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-label="t('charts.loan.progressAria', {
              label: title,
              pct: Math.round(loanCreditProgress.paidPct),
            })"
          >
            <div
              class="transaction-item__loan-fill"
              :class="`transaction-item__loan-fill--${loanCreditProgress.tone}`"
              :style="{ width: `${loanCreditProgress.paidPct}%` }"
            />
          </div>
          <span class="transaction-item__loan-pct font-mono-amount">
            {{ Math.round(loanCreditProgress.paidPct) }}%
          </span>
        </div>

        <div v-if="hasMobileChips" class="transaction-item__chips">
          <AppChip
            v-if="showPriorityChip"
            :label="t(`transaction.priority.${item.prioridad}`)"
            :icon="priorityMeta.icon"
            :variant="priorityMeta.variant"
          />
          <AppChip
            v-if="showLabelChip"
            :label="item.label"
            :variant="chipVariant"
          />
          <AppChip
            v-if="item.es_recurrente && !isLoan"
            class="transaction-item__chip-desktop"
            :label="t('transaction.recurring')"
            variant="recurring"
          />
          <AppChip
            v-if="!item.activo"
            :label="t('transaction.inactive')"
            variant="inactive"
          />
          <AppChip
            v-if="showCategoryChip"
            class="transaction-item__chip-category"
            :label="categoryPathLabel"
            :icon="categoryMeta.icon"
            variant="category"
          />
          <AppChip
            v-if="showLoanProgress"
            :label="t('transaction.installmentProgress', {
              current: item.cuota_numero,
              total: item.cuotas_totales,
            })"
            variant="credit"
          />
          <AppChip
            v-if="showLoanEndDate"
            :label="t('transaction.lastInstallmentChip', {
              date: formatDate(item.fecha_fin),
            })"
            variant="credit"
          />
        </div>
      </div>

      <div class="transaction-item__trail">
        <div class="transaction-item__money">
          <AmountDisplay
            :amount="primaryAmount"
            :currency="item.tipo_moneda"
            :type="transactionType"
            :crc-amount="primaryCrcAmount"
            :show-crc-equivalent="true"
          />
          <p
            v-if="showLoanInstallment"
            class="transaction-item__balance font-mono-amount"
          >
            {{ t('transaction.installmentChip', {
              amount: formatAmountCompact(item.monto, item.tipo_moneda),
            }) }}
          </p>
        </div>
        <ion-icon
          :icon="chevronForwardOutline"
          class="transaction-item__chevron"
          aria-hidden="true"
        />
      </div>
    </div>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonIcon } from '@ionic/vue'
import { chevronForwardOutline } from 'ionicons/icons'
import IconBadge from '@/components/ui/IconBadge.vue'
import AmountDisplay from '@/components/ui/AmountDisplay.vue'
import AppChip from '@/components/ui/AppChip.vue'
import {
  formatAmountCompact,
  formatDate,
  formatPercent,
  resolveChipVariant,
} from '@/utils/format'
import { formatAccountName } from '@/utils/accounts'
import {
  categoryGroupLabelKey,
  categoryLabelKey,
  resolveCategoryMeta,
  resolvePriorityMeta,
} from '@/utils/expenseTaxonomy'
import { isExpensePriority, resolveTransactionTitle } from '@/utils/transactionTitle'
import { loanProgressForItem } from '@/utils/tabCharts'

const props = defineProps({
  item: { type: Object, required: true },
  transactionType: {
    type: String,
    default: 'expense',
    validator: (v) => ['expense', 'income', 'loan'].includes(v),
  },
})

defineEmits(['select'])

const { t, te } = useI18n()

const chipVariant = computed(() => resolveChipVariant(props.item.label))

const isLoan = computed(() => props.transactionType === 'loan')
const isExpense = computed(() => props.transactionType === 'expense')

const title = computed(() => resolveTransactionTitle(props.item, props.transactionType))

const loanCreditProgress = computed(() => {
  if (!isLoan.value) return null
  const currency = props.item.tipo_moneda || 'CRC'
  return loanProgressForItem(props.item, { currencyTab: currency })
})

const accountLabel = computed(() => formatAccountName(props.item.cuenta, t))

const secondaryLine = computed(() => {
  if (isLoan.value) {
    const origen = String(props.item.origen || '').trim()
    const nota = String(props.item.nota || '').trim()
    const rowTitle = title.value
    if (origen && origen !== rowTitle) return nota ? `${origen} · ${nota}` : origen
    return nota && nota !== rowTitle ? nota : ''
  }
  if (!isExpense.value) return props.item.nota || ''

  const nota = String(props.item.nota || '').trim()
  if (nota && nota !== title.value) return nota
  return ''
})

/** One muted line under the title — account + optional note. */
const metaLine = computed(() => {
  const account = accountLabel.value
  const note = secondaryLine.value
  if (account && note) return `${account} · ${note}`
  return account || note || ''
})

const annualRate = computed(() => Number(props.item.porcentaje_interes_anual))
const showLoanRateLine = computed(
  () => isLoan.value && Number.isFinite(annualRate.value),
)
const isZeroRate = computed(() => showLoanRateLine.value && annualRate.value <= 0)
const ratePillLabel = computed(() => {
  if (isZeroRate.value) return '0%'
  return `${formatPercent(annualRate.value)}%`
})

const primaryAmount = computed(() => {
  if (isLoan.value && props.item.saldo_pendiente != null) {
    return props.item.saldo_pendiente
  }
  return props.item.monto
})

const primaryCrcAmount = computed(() => {
  if (isLoan.value && props.item.saldo_pendiente_crc != null) {
    return props.item.saldo_pendiente_crc
  }
  return props.item.monto_crc
})

const showLoanInstallment = computed(
  () => isLoan.value && props.item.monto != null,
)

const priorityMeta = computed(() => resolvePriorityMeta(props.item.prioridad))

const showPriorityChip = computed(
  () => isExpense.value && isExpensePriority(props.item.prioridad) && Boolean(priorityMeta.value),
)

const categoryMeta = computed(() => resolveCategoryMeta(props.item.categoria))

const categoryPathLabel = computed(() => {
  const meta = categoryMeta.value
  const groupKey = categoryGroupLabelKey(meta.group)
  const itemKey = categoryLabelKey(meta.key)
  const group = te(groupKey) ? t(groupKey) : meta.group
  const item = te(itemKey) ? t(itemKey) : meta.raw || props.item.categoria
  return t('transaction.categoryPath', { group, item })
})

const showCategoryChip = computed(
  () => isExpense.value && Boolean(props.item.categoria),
)

const showLabelChip = computed(() => {
  if (isLoan.value) {
    const label = String(props.item.label || '').trim()
    return Boolean(label) && label !== title.value
  }
  if (!isExpense.value) return Boolean(props.item.label)
  const label = String(props.item.label || '').trim()
  if (!label) return false
  if (label === title.value) return false
  if (label === props.item.categoria) return false
  return true
})

const showLoanProgress = computed(
  () =>
    isLoan.value &&
    Number.isFinite(props.item.cuota_numero) &&
    Number.isFinite(props.item.cuotas_totales) &&
    props.item.cuotas_totales > 0,
)

const showLoanEndDate = computed(() => isLoan.value && Boolean(props.item.fecha_fin))

const hasMobileChips = computed(
  () =>
    showPriorityChip.value ||
    showLabelChip.value ||
    showCategoryChip.value ||
    (props.item.es_recurrente && !isLoan.value) ||
    !props.item.activo ||
    showLoanProgress.value ||
    showLoanEndDate.value,
)
</script>

<style scoped>
.transaction-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 64px;
  padding: 12px 14px;
  background: transparent;
  border: none;
  border-bottom: 1px solid color-mix(in srgb, var(--color-border-subtle) 85%, transparent);
  text-align: left;
  cursor: pointer;
  font-family: inherit;
  color: inherit;
  box-sizing: border-box;
  transition:
    background var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.transaction-item--loan {
  align-items: stretch;
  min-height: 72px;
}

.transaction-item--loan .transaction-item__main {
  align-items: flex-start;
}

.transaction-item--loan .transaction-item__trail {
  padding-top: 2px;
}

.transaction-item--loan .transaction-item__badge {
  align-self: flex-start;
  margin-top: 2px;
}

.transaction-item:last-child {
  border-bottom: none;
}

.transaction-item:active {
  background: color-mix(in srgb, var(--color-primary-muted) 28%, transparent);
}

@media (hover: hover) and (pointer: fine) {
  .transaction-item:hover {
    background: color-mix(in srgb, var(--color-bg-muted) 88%, transparent);
  }
}

.transaction-item__badge {
  flex-shrink: 0;
  align-self: center;
}

.transaction-item__main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.transaction-item__copy {
  flex: 1;
  min-width: 0;
}

.transaction-item__title {
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.transaction-item__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.transaction-item__title-row .transaction-item__title {
  flex: 1;
  min-width: 0;
}

.transaction-item__rate-pill {
  flex-shrink: 0;
  padding: 2px 7px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-warning);
  background: color-mix(in srgb, var(--color-tag-credit-bg) 88%, transparent);
}

.transaction-item__rate-pill--zero {
  color: var(--color-income);
  background: color-mix(in srgb, var(--color-income-muted) 90%, transparent);
}

.transaction-item__meta {
  margin: 3px 0 0;
  font-size: var(--font-size-xs);
  line-height: 1.35;
  color: var(--color-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.transaction-item__loan-bar {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-top: 8px;
}

.transaction-item__loan-track {
  height: 4px;
  border-radius: var(--radius-full);
  background: var(--color-bg-inset);
  overflow: hidden;
  min-width: 0;
}

.transaction-item__loan-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--color-loan);
  transition: width var(--duration-normal) var(--ease-out);
}

.transaction-item__loan-fill--mortgage {
  background: linear-gradient(90deg, var(--color-primary), var(--color-accent));
}

.transaction-item__loan-fill--zero {
  background: var(--color-income);
}

.transaction-item__loan-fill--extra {
  background: linear-gradient(90deg, var(--color-loan), var(--color-warning));
}

.transaction-item__loan-pct {
  min-width: 2.25rem;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
  text-align: right;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.transaction-item__trail {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.transaction-item__money {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  min-width: 0;
}

.transaction-item__money :deep(.amount-display) {
  font-size: 0.9375rem;
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: 1.2;
}

.transaction-item__balance {
  margin: 0;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
  white-space: nowrap;
  text-align: right;
  line-height: 1.2;
}

.transaction-item__chevron {
  flex-shrink: 0;
  width: 14px;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  opacity: 0.28;
}

.transaction-item__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 8px;
}

.transaction-item__chip-category,
.transaction-item__chip-desktop {
  display: none;
}

@media (min-width: 640px) {
  .transaction-item {
    gap: 14px;
    min-height: 72px;
    padding: 14px 16px;
  }

  .transaction-item--loan {
    min-height: 72px;
  }

  .transaction-item__title {
    font-size: var(--font-size-base);
  }

  .transaction-item__meta {
    font-size: var(--font-size-sm);
  }

  .transaction-item__money :deep(.amount-display) {
    font-size: var(--font-size-base);
  }

  .transaction-item__chevron {
    width: 16px;
    font-size: var(--font-size-base);
    opacity: 0.4;
  }

  .transaction-item__chip-category,
  .transaction-item__chip-desktop {
    display: inline-flex;
  }
}

@media (prefers-reduced-motion: reduce) {
  .transaction-item__loan-fill {
    transition: none;
  }
}
</style>

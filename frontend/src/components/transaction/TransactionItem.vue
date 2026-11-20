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

        <LoanProgress
          v-if="hasLoanInstallmentProgress"
          class="transaction-item__loan-progress"
          variant="compact"
          :current="item.cuota_numero"
          :total="item.cuotas_totales"
          :show-percent="true"
        />

        <div
          v-if="hasChips"
          class="transaction-item__chips"
          :class="{ 'transaction-item__chips--critical': !item.activo }"
        >
          <AppChip
            v-if="showPriorityChip"
            class="transaction-item__chip-wide"
            :label="t(`transaction.priority.${item.prioridad}`)"
            :icon="priorityMeta.icon"
            :variant="priorityMeta.variant"
          />
          <AppChip
            v-if="showLabelChip"
            class="transaction-item__chip-wide"
            :label="item.label"
            :variant="chipVariant"
          />
          <AppChip
            v-if="item.es_recurrente && !isLoan"
            class="transaction-item__chip-wide"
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
            class="transaction-item__chip-wide"
            :label="categoryPathLabel"
            :icon="categoryMeta.icon"
            variant="category"
          />
          <AppChip
            v-if="showLoanEndDate"
            class="transaction-item__chip-wide"
            :label="t(loanEndChipKey, { date: formatDate(loanEndChipDate) })"
            variant="credit"
          />
        </div>
      </div>

      <div class="transaction-item__trail">
        <div class="transaction-item__money">
          <AmountDisplay
            :amount="primaryAmount"
            :currency="displayCurrency"
            :type="transactionType"
            :crc-amount="primaryCrcAmount"
            :show-crc-equivalent="showCrcEquivalent"
            :native-amount="nativeAmount"
            :native-currency="nativeCurrency"
          />
          <p
            v-if="showLoanBalance"
            class="transaction-item__balance font-mono-amount"
          >
            {{ t('transaction.balanceChip', {
              amount: formatAmountCompact(balanceAmount, displayCurrency),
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
import LoanProgress from '@/components/loan/LoanProgress.vue'
import {
  formatAmountCompact,
  formatDate,
  formatPercent,
  resolveChipVariant,
} from '@/utils/format'
import { isScheduledPayItem } from '@/utils/listOrganize'
import { formatAccountName } from '@/utils/accounts'
import {
  categoryGroupLabelKey,
  categoryLabelKey,
  resolveCategoryMeta,
  resolvePriorityMeta,
} from '@/utils/expenseTaxonomy'
import { isExpensePriority, resolveTransactionTitle } from '@/utils/transactionTitle'
import {
  amountForCurrencyTab,
  displayCurrencyForTab,
} from '@/utils/tabCharts'
import { useCurrencyFilter } from '@/composables/useCurrencyFilter'

const props = defineProps({
  item: { type: Object, required: true },
  transactionType: {
    type: String,
    default: 'expense',
    validator: (v) => ['expense', 'income', 'loan'].includes(v),
  },
  byPayDate: { type: Boolean, default: false },
})

defineEmits(['select'])

const { t, te } = useI18n()
const { currencyTab } = useCurrencyFilter()

const displayCurrency = computed(() => displayCurrencyForTab(currencyTab.value))

const chipVariant = computed(() => resolveChipVariant(props.item.label))

const isLoan = computed(() => props.transactionType === 'loan')
const isExpense = computed(() => props.transactionType === 'expense')

const title = computed(() => resolveTransactionTitle(props.item, props.transactionType))

const hasLoanInstallmentProgress = computed(
  () =>
    isLoan.value &&
    Number.isFinite(Number(props.item.cuota_numero)) &&
    Number.isFinite(Number(props.item.cuotas_totales)) &&
    Number(props.item.cuotas_totales) > 0,
)

const accountLabel = computed(() => formatAccountName(props.item.cuenta, t))

const loanProgressLabel = computed(() => {
  if (
    !isLoan.value ||
    !Number.isFinite(props.item.cuota_numero) ||
    !Number.isFinite(props.item.cuotas_totales) ||
    props.item.cuotas_totales <= 0
  ) {
    return ''
  }
  return t('transaction.installmentProgress', {
    current: props.item.cuota_numero,
    total: props.item.cuotas_totales,
  })
})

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

/** One muted line — account · cuota n/m · note. Keeps mobile free of chip clutter. */
const metaLine = computed(() => {
  const parts = []
  if (accountLabel.value) parts.push(accountLabel.value)
  if (loanProgressLabel.value) parts.push(loanProgressLabel.value)
  if (props.item._collapsedPay && Number(props.item.dias_laborales_count) > 1) {
    parts.push(
      t('detail.workdaysValue', {
        days: props.item.dias_laborales_count,
        amount: formatAmountCompact(
          props.item.monto_dia,
          props.item.tipo_moneda || displayCurrency.value,
        ),
      }),
    )
  } else if (isScheduledPayItem(props.item) && props.item.fecha_emision) {
    parts.push(formatDate(props.item.fecha_emision))
  } else if (props.byPayDate) {
    const pay = props.item.fecha_pago || props.item.fecha_emision
    if (pay) parts.push(formatDate(pay))
  }
  if (secondaryLine.value) parts.push(secondaryLine.value)
  return parts.join(' · ')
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

const primaryAmount = computed(() =>
  amountForCurrencyTab(props.item, currencyTab.value),
)

/** ≈ CRC under USD primary. Hidden on phone via CSS. */
const primaryCrcAmount = computed(() => {
  if (displayCurrency.value === 'CRC') return null
  if (props.item.monto_crc != null) return Number(props.item.monto_crc)
  return null
})

const showCrcEquivalent = computed(() => displayCurrency.value !== 'CRC')

const nativeCurrency = computed(() => String(props.item.tipo_moneda || '').trim())
const nativeAmount = computed(() => Number(props.item.monto) || 0)

const balanceAmount = computed(() =>
  amountForCurrencyTab(props.item, currencyTab.value, {
    field: 'saldo_pendiente',
    crcField: 'saldo_pendiente_crc',
  }),
)

/** Loans: cuota primary; saldo under it. */
const showLoanBalance = computed(
  () => isLoan.value && props.item.saldo_pendiente != null,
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

/** Prefer priority over long category paths when both exist. */
const showCategoryChip = computed(
  () =>
    isExpense.value &&
    Boolean(props.item.categoria) &&
    !showPriorityChip.value,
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

const loanEndChipDate = computed(
  () => props.item.fecha_limite_ultima || props.item.fecha_fin || '',
)

const loanEndChipKey = computed(() =>
  props.item.fecha_limite_ultima
    ? 'transaction.lastChargeDueChip'
    : 'transaction.lastInstallmentChip',
)

const showLoanEndDate = computed(
  () => isLoan.value && Boolean(loanEndChipDate.value),
)

/** Inactive always; richer chips from 640px (CSS). */
const hasChips = computed(
  () =>
    !props.item.activo ||
    showPriorityChip.value ||
    showLabelChip.value ||
    showCategoryChip.value ||
    (props.item.es_recurrente && !isLoan.value) ||
    showLoanEndDate.value,
)
</script>

<style scoped>
.transaction-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--layout-row-height);
  padding: var(--space-3) var(--layout-card-padding);
  background: transparent;
  border: none;
  border-bottom: 1px solid color-mix(in srgb, var(--color-border-subtle) 80%, transparent);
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
  align-items: center;
}

.transaction-item:last-child {
  border-bottom: none;
}

.transaction-item:active {
  background: color-mix(in srgb, var(--color-primary-muted) 28%, transparent);
  transform: scale(0.995);
}

@media (hover: hover) and (pointer: fine) {
  .transaction-item:hover {
    background: color-mix(in srgb, var(--color-primary-muted) 18%, transparent);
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
  gap: var(--space-3);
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
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.transaction-item__title-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.transaction-item__title-row .transaction-item__title {
  flex: 1;
  min-width: 0;
}

.transaction-item__rate-pill {
  flex-shrink: 0;
  padding: 1px 6px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-warning);
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--color-warning) 35%, transparent);
}

.transaction-item__rate-pill--zero {
  color: var(--color-income);
  border-color: color-mix(in srgb, var(--color-income) 35%, transparent);
}

.transaction-item__meta {
  margin: 2px 0 0;
  font-size: var(--font-size-xs);
  line-height: 1.3;
  color: var(--color-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Progress bar: desktop/tablet only — phone uses meta “n/m” */
.transaction-item__loan-progress {
  display: none;
  width: 100%;
  margin-top: var(--space-2);
}

.transaction-item__trail {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  flex-shrink: 0;
}

.transaction-item__money {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  min-width: 0;
}

.transaction-item__money :deep(.amount-display) {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: 1.2;
}

/* Phone: one amount line — no FX secondary */
.transaction-item__money :deep(.amount-display__crc) {
  display: none;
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
  display: none;
}

.transaction-item__chips {
  display: none;
  flex-wrap: wrap;
  gap: var(--space-1);
  margin-top: var(--space-2);
}

.transaction-item__chips--critical {
  display: flex;
}

/* Phone: only inactive (critical). Rest from 640px. */
.transaction-item__chip-wide {
  display: none;
}

@media (min-width: 640px) {
  .transaction-item {
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
  }

  .transaction-item--loan {
    align-items: stretch;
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

  .transaction-item__title {
    font-size: var(--font-size-base);
  }

  .transaction-item__meta {
    font-size: var(--font-size-sm);
  }

  .transaction-item__rate-pill {
    padding: 2px 7px;
    background: color-mix(in srgb, var(--color-tag-credit-bg) 88%, transparent);
    border: none;
  }

  .transaction-item__rate-pill--zero {
    background: color-mix(in srgb, var(--color-income-muted) 90%, transparent);
  }

  .transaction-item__loan-progress {
    display: block;
  }

  .transaction-item__money :deep(.amount-display) {
    font-size: var(--font-size-base);
  }

  .transaction-item__money :deep(.amount-display__crc) {
    display: block;
  }

  .transaction-item__chevron {
    display: block;
    flex-shrink: 0;
    width: 16px;
    font-size: var(--font-size-base);
    color: var(--color-text-muted);
    opacity: 0.4;
  }

  .transaction-item__chips {
    display: flex;
  }

  .transaction-item__chip-wide {
    display: inline-flex;
  }
}

</style>

<template>
  <IonModal
    :is-open="isOpen"
    :breakpoints="sheetBreakpoints"
    :initial-breakpoint="sheetInitial"
    :expand-to-scroll="false"
    :handle="isSheet"
    handle-behavior="cycle"
    class="period-flow-detail"
    :class="{ 'period-flow-detail--sheet': isSheet, 'period-flow-detail--card': !isSheet }"
    @didDismiss="onDidDismiss"
  >
    <IonContent
      class="period-flow-detail__content"
      :scroll-y="true"
      :force-overscroll="false"
    >
      <div class="period-flow-detail__sheet">
        <header class="period-flow-detail__header">
          <div class="period-flow-detail__titles">
            <h2 class="period-flow-detail__title">{{ t('home.flowDetailTitle') }}</h2>
            <p class="period-flow-detail__subtitle">{{ t('home.flowDetailHint') }}</p>
          </div>
          <button
            type="button"
            class="period-flow-detail__close"
            :aria-label="t('common.close')"
            @click="close"
          >
            {{ t('common.close') }}
          </button>
        </header>

        <div class="period-flow-detail__summary">
          <span class="period-flow-detail__summary-label">{{ t('home.balance') }}</span>
          <span
            class="period-flow-detail__summary-value font-mono-amount"
            :class="
              detail.net >= 0
                ? 'period-flow-detail__summary-value--pos'
                : 'period-flow-detail__summary-value--neg'
            "
          >
            {{ netDisplay }}
          </span>
          <ul class="period-flow-detail__totals">
            <li>
              <span class="period-flow-detail__dot period-flow-detail__dot--income" />
              {{ t('home.income') }}
              <span class="font-mono-amount">{{ formatAmount(detail.income, detail.displayCurrency) }}</span>
            </li>
            <li>
              <span class="period-flow-detail__dot period-flow-detail__dot--expense" />
              {{ t('home.expenses') }}
              <span class="font-mono-amount">{{ formatAmount(detail.expense, detail.displayCurrency) }}</span>
            </li>
          </ul>
        </div>

        <EmptyState
          v-if="!detail.sections.length"
          class="period-flow-detail__empty"
          :message="emptyMessage || t('home.flowDetailEmpty')"
          :icon="listOutline"
        />

        <div v-else class="period-flow-detail__sections">
          <section
            v-for="section in detail.sections"
            :key="section.key"
            class="period-flow-detail__section"
          >
            <header class="period-flow-detail__section-head">
              <h3 class="period-flow-detail__section-title">
                {{ sectionLabel(section.key) }}
                <span class="period-flow-detail__count">{{ section.rows.length }}</span>
              </h3>
              <span
                class="period-flow-detail__section-total font-mono-amount"
                :class="`period-flow-detail__section-total--${section.key}`"
              >
                {{ formatAmount(section.total, detail.displayCurrency) }}
              </span>
            </header>

            <ul class="period-flow-detail__list">
              <li v-for="row in section.rows" :key="row.key">
                <button
                  type="button"
                  class="period-flow-detail__row"
                  @click.stop.prevent="openRow(row)"
                >
                  <div class="period-flow-detail__row-main">
                    <span class="period-flow-detail__row-title">{{ row.title }}</span>
                    <span class="period-flow-detail__row-meta">{{ accountLabel(row.account) }}</span>
                    <span
                      v-if="showNative(row)"
                      class="period-flow-detail__row-native font-mono-amount"
                    >
                      {{ formatAmount(row.nativeAmount, row.nativeCurrency) }}
                    </span>
                  </div>
                  <div class="period-flow-detail__row-end">
                    <AmountDisplay
                      :amount="row.amount"
                      :currency="row.currency"
                      :type="amountType(row)"
                      :crc-amount="row.crcAmount"
                      :show-crc-equivalent="false"
                    />
                    <ion-icon
                      class="period-flow-detail__row-chevron"
                      :icon="chevronForwardOutline"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </IonContent>
  </IonModal>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { IonContent, IonIcon, IonModal } from '@ionic/vue'
import { chevronForwardOutline, listOutline } from 'ionicons/icons'
import AmountDisplay from '@/components/ui/AmountDisplay.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { formatAccountName } from '@/utils/accounts'
import { CURRENCY_FILTER_TOTAL } from '@/constants/currencyFilter'
import { formatAmount, formatAmountCompact } from '@/utils/format'
import { buildFlowDetailSections } from '@/utils/homeCharts'

const DESKTOP_MQ = '(min-width: 768px)'

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  expenses: { type: Array, default: () => [] },
  income: { type: Array, default: () => [] },
  loans: { type: Array, default: () => [] },
  currencyTab: { type: String, default: CURRENCY_FILTER_TOTAL },
  emptyMessage: { type: String, default: '' },
})

const emit = defineEmits(['update:isOpen'])

const { t } = useI18n()
const router = useRouter()

/** Navigate after the sheet finishes dismissing (Ionic otherwise drops the route). */
const pendingPath = ref(null)

const isDesktop = ref(
  typeof window !== 'undefined' ? window.matchMedia(DESKTOP_MQ).matches : false,
)

let mediaQuery = null

function syncDesktop(event) {
  isDesktop.value = event.matches
}

onMounted(() => {
  mediaQuery = window.matchMedia(DESKTOP_MQ)
  isDesktop.value = mediaQuery.matches
  mediaQuery.addEventListener('change', syncDesktop)
})

onUnmounted(() => {
  mediaQuery?.removeEventListener('change', syncDesktop)
})

/** Sheet on mobile; card modal on desktop (scrolls inside a fixed height). */
const isSheet = computed(() => !isDesktop.value)
const sheetBreakpoints = computed(() => (isSheet.value ? [0, 0.55, 0.92, 1] : undefined))
const sheetInitial = computed(() => (isSheet.value ? 0.92 : undefined))

const detail = computed(() =>
  buildFlowDetailSections({
    expenses: props.expenses,
    income: props.income,
    loans: props.loans,
    currencyTab: props.currencyTab,
  }),
)

const netDisplay = computed(() => {
  const formatted = formatAmountCompact(Math.abs(detail.value.net), detail.value.displayCurrency)
  return detail.value.net < 0 ? `-${formatted}` : formatted
})

function sectionLabel(key) {
  if (key === 'income') return t('home.income')
  return t('home.expenses')
}

function amountType(row) {
  if (row?.titleType === 'income' || row?.routeType === 'income') return 'income'
  // Debt installments stay visually as expenses in the movements list
  return 'expense'
}

function accountLabel(cuenta) {
  return formatAccountName(cuenta, t) || t('common.none')
}

function showNative(row) {
  return (
    detail.value.combined &&
    row.nativeCurrency &&
    row.nativeCurrency !== 'CRC' &&
    row.nativeAmount > 0
  )
}

function close() {
  pendingPath.value = null
  emit('update:isOpen', false)
}

function resolveDetailPath(row) {
  if (row.item?._salarySource) return '/tabs/salary'

  const index = row.item?._originalIndex
  if (index == null) return null

  return `/detail/${row.routeType}/${index}`
}

function openRow(row) {
  const path = resolveDetailPath(row)
  if (!path) return
  pendingPath.value = path
  emit('update:isOpen', false)
}

function onDidDismiss() {
  emit('update:isOpen', false)
  const path = pendingPath.value
  pendingPath.value = null
  if (path) router.push(path)
}
</script>

<style scoped>
.period-flow-detail__sheet {
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-sizing: border-box;
  padding: 8px 16px calc(32px + env(safe-area-inset-bottom, 0px));
  background: var(--color-bg);
}

.period-flow-detail__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.period-flow-detail__title {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.period-flow-detail__subtitle {
  margin: 4px 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.period-flow-detail__close {
  appearance: none;
  border: 1px solid var(--color-border);
  background: var(--color-bg-elevated);
  color: var(--color-text-secondary);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  min-height: var(--layout-control-height);
  padding: 0 12px;
  border-radius: var(--radius-md);
  cursor: pointer;
  flex-shrink: 0;
}

.period-flow-detail__summary {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 14px 12px;
  border-radius: var(--radius-xl);
  border: 1px solid var(--color-border);
  background:
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--color-primary-muted) 65%, var(--color-bg-elevated)),
      var(--color-bg-elevated) 50%
    );
}

.period-flow-detail__summary-label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.period-flow-detail__summary-value {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.period-flow-detail__summary-value--pos {
  color: var(--color-income);
}

.period-flow-detail__summary-value--neg {
  color: var(--color-expense);
}

.period-flow-detail__totals {
  list-style: none;
  margin: 4px 0 0;
  padding: 10px 0 0;
  border-top: 1px solid var(--color-border-subtle);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.period-flow-detail__totals li {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 8px;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.period-flow-detail__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
}

.period-flow-detail__dot--income { background: var(--color-income); }
.period-flow-detail__dot--expense { background: var(--color-expense); }
.period-flow-detail__dot--loan { background: var(--color-loan); }

.period-flow-detail__sections {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-bottom: 8px;
}

.period-flow-detail__section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
  padding: 0 2px;
}

.period-flow-detail__section-title {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.period-flow-detail__count {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
  background: var(--color-bg-muted);
  border-radius: var(--radius-full);
  padding: 2px 7px;
}

.period-flow-detail__section-total {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.period-flow-detail__section-total--income { color: var(--color-income); }
.period-flow-detail__section-total--expense { color: var(--color-expense); }
.period-flow-detail__section-total--loan { color: var(--color-loan); }

.period-flow-detail__list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-bg-elevated);
  overflow: hidden;
}

.period-flow-detail__row {
  appearance: none;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  text-align: left;
  border: none;
  border-bottom: 1px solid var(--color-border-subtle);
  background: transparent;
  color: inherit;
  font: inherit;
  padding: 12px 12px;
  min-height: var(--layout-row-height);
  cursor: pointer;
  transition: background var(--duration-fast) var(--ease-out);
}

.period-flow-detail__list li:last-child .period-flow-detail__row {
  border-bottom: none;
}

.period-flow-detail__row:active {
  background: color-mix(in srgb, var(--color-primary-muted) 45%, var(--color-bg-muted));
}

.period-flow-detail__row-end {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}

.period-flow-detail__row-chevron {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  opacity: 0.45;
}

.period-flow-detail__row-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}

.period-flow-detail__row-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.period-flow-detail__row-meta,
.period-flow-detail__row-native {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.period-flow-detail__empty {
  padding: 12px 0;
}

@media (min-width: 768px) {
  .period-flow-detail__sheet {
    padding: 20px 20px 28px;
  }
}
</style>

<!-- Modal host vars must be global: scoped styles do not reach ion-modal. -->
<style>
ion-modal.period-flow-detail {
  --background: var(--color-bg);
}

ion-modal.period-flow-detail ion-content.period-flow-detail__content {
  --background: var(--color-bg);
}

/* Mobile sheet: tall enough to read; content scrolls without forcing 100%. */
ion-modal.period-flow-detail.period-flow-detail--sheet {
  --border-radius: 16px 16px 0 0;
}

/* Desktop card: fixed viewport height so IonContent can scroll the list. */
ion-modal.period-flow-detail.period-flow-detail--card {
  --width: min(28rem, 92vw);
  --height: min(85vh, 52rem);
  --max-width: 28rem;
  --border-radius: 16px;
  --box-shadow: var(--shadow-lg, 0 16px 40px rgb(0 0 0 / 0.18));
}

ion-modal.period-flow-detail.period-flow-detail--card::part(content) {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

ion-modal.period-flow-detail.period-flow-detail--card ion-content.period-flow-detail__content {
  flex: 1 1 auto;
  min-height: 0;
}
</style>

<template>
  <div class="transaction-list">
    <ListOrganizeBar
      v-if="items.length > 0"
      :transaction-type="transactionType"
      :group-key="groupKey"
      :sort-key="sortKey"
      :sort-dir="sortDir"
      :by-pay-date="byPayDate"
      @update:group-key="onGroupKey"
      @update:sort-key="onSortKey"
      @update:sort-dir="onSortDir"
      @update:by-pay-date="onByPayDate"
    />

    <EmptyState
      v-if="items.length === 0"
      :message="emptyMessage"
      :icon="emptyIcon"
    />
    <template v-else>
      <section
        v-for="group in groups"
        :key="`${sortKey}-${sortDir}-${byPayDate}-${group.key}`"
        class="transaction-list__group"
      >
        <header
          v-if="group.header"
          class="transaction-list__header"
        >
          {{ group.header }}
        </header>
        <div class="transaction-list__card">
          <TransactionItem
            v-for="item in group.entries"
            :key="rowKey(item, group.key)"
            :item="item"
            :transaction-type="transactionType"
            :by-pay-date="byPayDate && groupKey !== 'date'"
            @select="onSelect(item)"
          />
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { calendarOutline, walletOutline } from 'ionicons/icons'
import TransactionItem from './TransactionItem.vue'
import ListOrganizeBar from './ListOrganizeBar.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { GROUP_KEYS, SORT_KEYS, organizeItems } from '@/utils/listOrganize'
import { useCurrencyFilter } from '@/composables/useCurrencyFilter'

const props = defineProps({
  items: { type: Array, default: () => [] },
  transactionType: { type: String, required: true },
  routeType: { type: String, required: true },
  emptyMessage: { type: String, required: true },
})

const router = useRouter()
const { t, te } = useI18n()
const { currencyTab } = useCurrencyFilter()

const emptyIcon = computed(() =>
  props.transactionType === 'loan' ? walletOutline : calendarOutline,
)

const groupKey = ref(props.transactionType === 'loan' ? 'label' : 'date')
const sortKey = ref(props.transactionType === 'loan' ? 'balance' : 'date')
const sortDir = ref('desc')
const byPayDate = ref(true)

watch(
  () => props.transactionType,
  (type) => {
    const groups = GROUP_KEYS[type] || GROUP_KEYS.expense
    const sorts = SORT_KEYS[type] || SORT_KEYS.expense
    if (type === 'income') byPayDate.value = false
    if (type === 'loan') {
      groupKey.value = groups.includes('label') ? 'label' : groups[0]
      sortKey.value = sorts.includes('balance') ? 'balance' : sorts[0]
      sortDir.value = 'desc'
      return
    }
    if (!groups.includes(groupKey.value)) groupKey.value = 'date'
    if (!sorts.includes(sortKey.value)) sortKey.value = 'date'
  },
)

const groups = computed(() =>
  organizeItems(props.items, {
    type: props.transactionType,
    groupKey: groupKey.value,
    sortKey: sortKey.value,
    sortDir: sortDir.value,
    byPayDate: byPayDate.value,
    currencyTab: currencyTab.value,
    t,
    te,
  }),
)

function onGroupKey(value) {
  groupKey.value = value
}

function onSortKey(value) {
  sortKey.value = value
  // Rate / amount / etc. need a flat list (or matching group) to be visible
  if (value !== 'date' && groupKey.value === 'date') {
    groupKey.value = value === 'rate' ? 'rate' : 'none'
  }
  if (value === 'date' && (groupKey.value === 'none' || groupKey.value === 'rate')) {
    groupKey.value = 'date'
  }
}

function onSortDir(value) {
  sortDir.value = value
}

function onByPayDate(value) {
  byPayDate.value = Boolean(value)
}

function rowKey(item, groupKeyValue) {
  const index = item._originalIndex ?? item.id ?? 'x'
  const date = byPayDate.value
    ? item.fecha_pago || item.fecha_emision || ''
    : item.fecha_emision || item.fecha_pago || ''
  const cuota = item.cuota_numero ?? ''
  return `${groupKeyValue}-${index}-${date}-${cuota}-${item.cuenta}-${item.monto}-${item._collapsedPay ? 'p' : 'd'}`
}

function onSelect(item) {
  if (item._salarySource) {
    router.push('/tabs/salary')
    return
  }

  const index = item._originalIndex ?? props.items.indexOf(item)
  router.push(`/detail/${props.routeType}/${index}`)
}
</script>

<style scoped>
.transaction-list {
  padding-top: var(--space-1);
}

.transaction-list__group {
  margin-bottom: var(--layout-stack);
}

.transaction-list__header {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  padding: 0 var(--space-1) var(--space-2);
  margin: 0;
}

.transaction-list__card {
  position: relative;
  isolation: isolate;
  background:
    radial-gradient(
      ellipse 90% 70% at 100% 0%,
      color-mix(in srgb, var(--color-primary) 10%, transparent),
      transparent 55%
    ),
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-primary-muted) 28%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 32%
    );
  border: 1px solid color-mix(in srgb, var(--color-primary) 12%, var(--color-border-subtle));
  border-radius: var(--layout-card-radius);
  box-shadow:
    0 8px 22px color-mix(in srgb, var(--color-primary) 8%, transparent),
    var(--shadow-sm);
  overflow: hidden;
  transition:
    transform var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.transaction-list__card::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 48%, transparent);
  opacity: 0.45;
}

@media (hover: hover) and (pointer: fine) {
  .transaction-list__card:hover {
    transform: translateY(-1px);
    border-color: color-mix(in srgb, var(--color-primary) 22%, var(--color-border));
    box-shadow:
      0 14px 28px color-mix(in srgb, var(--color-primary) 12%, transparent),
      var(--shadow-md);
  }
}

.transaction-list__card :deep(.transaction-item) {
  padding-inline: var(--layout-card-padding);
}

.transaction-list__card .transaction-item:last-child {
  border-bottom: none;
}

@media (min-width: 1024px) {
  .transaction-list {
    padding-top: var(--space-4);
  }

  .transaction-list__group {
    margin-bottom: var(--space-5);
  }

  .transaction-list__card {
    border-radius: var(--radius-xl);
    box-shadow:
      0 10px 26px color-mix(in srgb, var(--color-primary) 8%, transparent),
      var(--shadow-sm);
  }
}
</style>

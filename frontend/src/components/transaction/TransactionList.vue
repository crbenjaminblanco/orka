<template>
  <div class="transaction-list">
    <ListOrganizeBar
      v-if="items.length > 0"
      :transaction-type="transactionType"
      :group-key="groupKey"
      :sort-key="sortKey"
      :sort-dir="sortDir"
      @update:group-key="onGroupKey"
      @update:sort-key="onSortKey"
      @update:sort-dir="onSortDir"
    />

    <EmptyState
      v-if="items.length === 0"
      :message="emptyMessage"
      :icon="emptyIcon"
    />
    <template v-else>
      <section
        v-for="group in groups"
        :key="group.key"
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

const props = defineProps({
  items: { type: Array, default: () => [] },
  transactionType: { type: String, required: true },
  routeType: { type: String, required: true },
  emptyMessage: { type: String, required: true },
})

const router = useRouter()
const { t, te } = useI18n()

const emptyIcon = computed(() =>
  props.transactionType === 'loan' ? walletOutline : calendarOutline,
)

const groupKey = ref(props.transactionType === 'loan' ? 'label' : 'date')
const sortKey = ref(props.transactionType === 'loan' ? 'balance' : 'date')
const sortDir = ref('desc')

watch(
  () => props.transactionType,
  (type) => {
    const groups = GROUP_KEYS[type] || GROUP_KEYS.expense
    const sorts = SORT_KEYS[type] || SORT_KEYS.expense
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

function rowKey(item, groupKeyValue) {
  const index = item._originalIndex ?? item.id ?? item.fecha_emision
  return `${groupKeyValue}-${index}-${item.cuenta}-${item.monto}`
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
  padding-top: 4px;
}

.transaction-list__group {
  margin-bottom: 16px;
}

.transaction-list__header {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  padding: 0 4px 8px;
  margin: 0;
}

.transaction-list__card {
  background: color-mix(in srgb, var(--color-bg-elevated) 96%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  border-radius: 20px;
  box-shadow:
    0 8px 24px color-mix(in srgb, var(--color-primary) 6%, transparent),
    var(--shadow-sm);
  overflow: hidden;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.transaction-list__card :deep(.transaction-item) {
  /* Keep amount + chevron flush with the card’s inner edge */
  padding-inline: 14px;
}

.transaction-list__card .transaction-item:last-child {
  border-bottom: none;
}

@media (min-width: 1024px) {
  .transaction-list {
    padding-top: 16px;
  }

  .transaction-list__group {
    margin-bottom: 20px;
  }

  .transaction-list__card {
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-md);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: var(--color-bg-elevated);
  }
}
</style>

<template>
  <div class="transaction-list">
    <ListOrganizeBar
      v-if="items.length > 0"
      :transaction-type="transactionType"
      :group-key="groupKey"
      :sort-key="sortKey"
      :sort-dir="sortDir"
      @update:group-key="groupKey = $event"
      @update:sort-key="sortKey = $event"
      @update:sort-dir="sortDir = $event"
    />

    <EmptyState
      v-if="items.length === 0"
      :message="emptyMessage"
      :icon="calendarOutline"
    />
    <template v-else>
      <section
        v-for="group in groups"
        :key="group.key"
        class="transaction-list__group"
      >
        <header class="transaction-list__header">{{ group.header }}</header>
        <div class="transaction-list__card">
          <TransactionItem
            v-for="(item, index) in group.entries"
            :key="`${group.key}-${index}`"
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
import { calendarOutline } from 'ionicons/icons'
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

const groupKey = ref('date')
const sortKey = ref('date')
const sortDir = ref('desc')

watch(
  () => props.transactionType,
  (type) => {
    const groups = GROUP_KEYS[type] || GROUP_KEYS.expense
    const sorts = SORT_KEYS[type] || SORT_KEYS.expense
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

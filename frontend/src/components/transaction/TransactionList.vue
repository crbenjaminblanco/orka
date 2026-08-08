<template>
  <div class="transaction-list page-container">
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
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { calendarOutline } from 'ionicons/icons'
import TransactionItem from './TransactionItem.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { groupByDate } from '@/utils/format'

const props = defineProps({
  items: { type: Array, default: () => [] },
  transactionType: { type: String, required: true },
  routeType: { type: String, required: true },
  emptyMessage: { type: String, required: true },
})

const router = useRouter()
const groups = computed(() => groupByDate(props.items))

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
  padding-top: 8px;
}

.transaction-list__group {
  margin-bottom: 20px;
}

.transaction-list__header {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  padding: 0 4px 8px;
}

.transaction-list__card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.transaction-list__card .transaction-item:last-child {
  border-bottom: none;
}

@media (min-width: 1024px) {
  .transaction-list {
    padding-top: 16px;
    max-width: var(--layout-content-rail);
    margin-inline: auto;
  }

  .transaction-list__group {
    margin-bottom: 24px;
  }

  .transaction-list__card {
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-md);
  }
}
</style>

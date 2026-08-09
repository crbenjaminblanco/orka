<template>
  <div class="icon-badge" :class="badgeClass">
    <ion-icon :icon="resolvedIcon" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { IonIcon } from '@ionic/vue'
import {
  arrowDownOutline,
  arrowUpOutline,
  walletOutline,
} from 'ionicons/icons'
import { resolveCategoryMeta } from '@/utils/expenseTaxonomy'

const props = defineProps({
  type: {
    type: String,
    default: 'expense',
    validator: (v) => ['expense', 'income', 'loan'].includes(v),
  },
  /** Expense category — drives a more specific icon when type is expense */
  category: {
    type: String,
    default: null,
  },
})

const resolvedIcon = computed(() => {
  if (props.type === 'income') return arrowUpOutline
  if (props.type === 'loan') return walletOutline
  if (props.type === 'expense' && props.category) {
    return resolveCategoryMeta(props.category).icon
  }
  return arrowDownOutline
})

const badgeClass = computed(() => {
  if (props.type === 'income') return 'icon-badge--income'
  if (props.type === 'loan') return 'icon-badge--loan'
  return 'icon-badge--expense'
})
</script>

<style scoped>
.icon-badge {
  width: var(--layout-control-height);
  height: var(--layout-control-height);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

@media (max-width: 639px) {
  .icon-badge {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    font-size: 15px;
  }
}

.icon-badge--expense {
  color: var(--color-expense);
  background: var(--color-expense-muted);
}

.icon-badge--income {
  color: var(--color-income);
  background: var(--color-income-muted);
}

.icon-badge--loan {
  color: var(--color-loan);
  background: var(--color-loan-muted);
}
</style>

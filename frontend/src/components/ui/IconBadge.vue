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
  /** Expense category � drives a more specific icon when type is expense */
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
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-base);
  flex-shrink: 0;
  box-shadow:
    0 4px 12px color-mix(in srgb, currentColor 12%, transparent),
    inset 0 1px 0 color-mix(in srgb, #ffffff 45%, transparent);
}

@media (min-width: 640px) {
  .icon-badge {
    width: var(--layout-control-height);
    height: var(--layout-control-height);
    border-radius: 14px;
    font-size: var(--font-size-lg);
  }
}

.icon-badge--expense {
  color: var(--color-expense);
  background:
    radial-gradient(
      circle at 30% 25%,
      color-mix(in srgb, var(--color-expense-muted) 95%, transparent),
      var(--color-expense-muted)
    );
  border: 1px solid color-mix(in srgb, var(--color-expense) 14%, transparent);
}

.icon-badge--income {
  color: var(--color-income);
  background:
    radial-gradient(
      circle at 30% 25%,
      color-mix(in srgb, var(--color-income-muted) 95%, transparent),
      var(--color-income-muted)
    );
  border: 1px solid color-mix(in srgb, var(--color-income) 14%, transparent);
}

.icon-badge--loan {
  color: var(--color-loan);
  background:
    radial-gradient(
      circle at 30% 25%,
      color-mix(in srgb, var(--color-loan-muted) 95%, transparent),
      var(--color-loan-muted)
    );
  border: 1px solid color-mix(in srgb, var(--color-loan) 14%, transparent);
}
</style>

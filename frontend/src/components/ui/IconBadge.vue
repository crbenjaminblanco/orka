<template>
  <div class="icon-badge" :class="[`icon-badge--${type}`]">
    <ion-icon :icon="icon" />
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

const props = defineProps({
  type: {
    type: String,
    default: 'expense',
    validator: (v) => ['expense', 'income', 'loan'].includes(v),
  },
})

const icon = computed(() => {
  if (props.type === 'income') return arrowUpOutline
  if (props.type === 'loan') return walletOutline
  return arrowDownOutline
})
</script>

<style scoped>
.icon-badge {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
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

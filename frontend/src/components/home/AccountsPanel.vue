<template>
  <div class="accounts-panel">
    <AccountCard
      v-for="account in sortedAccounts"
      :key="account.nombre"
      :account="account"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AccountCard from '@/components/home/AccountCard.vue'

const props = defineProps({
  accounts: {
    type: Array,
    required: true,
  },
})

const sortedAccounts = computed(() =>
  [...props.accounts].sort((a, b) => {
    const aHasCycle = a.fecha_corte != null
    const bHasCycle = b.fecha_corte != null
    if (aHasCycle !== bHasCycle) return aHasCycle ? -1 : 1
    return a.nombre.localeCompare(b.nombre)
  }),
)
</script>

<style scoped>
.accounts-panel {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--layout-gap);
}

@media (min-width: 640px) {
  .accounts-panel {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .accounts-panel {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (min-width: 1440px) {
  .accounts-panel {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>

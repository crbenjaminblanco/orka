<template>
  <div class="accounts-panel">
    <section
      v-for="group in accountGroups"
      :key="group.tipo"
      class="accounts-panel__group"
    >
      <header class="accounts-panel__heading">{{ group.label }}</header>
      <div class="accounts-panel__grid">
        <AccountCard
          v-for="account in group.accounts"
          :key="account.nombre"
          :account="account"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AccountCard from '@/components/home/AccountCard.vue'
import { resolveAccountTipo } from '@/utils/accounts'

const props = defineProps({
  accounts: {
    type: Array,
    required: true,
  },
})

const { t } = useI18n()

const TYPE_ORDER = ['efectivo', 'debito', 'credito']

const TYPE_LABEL_KEY = {
  efectivo: 'accounts.groups.cash',
  debito: 'accounts.groups.debit',
  credito: 'accounts.groups.credit',
}

function sortWithinType(a, b) {
  if (a.nombre === 'Cash') return -1
  if (b.nombre === 'Cash') return 1
  return a.nombre.localeCompare(b.nombre, 'es')
}

/** Order: Cash → Débito → Crédito */
const accountGroups = computed(() => {
  const buckets = {
    efectivo: [],
    debito: [],
    credito: [],
  }

  for (const account of props.accounts) {
    buckets[resolveAccountTipo(account)].push(account)
  }

  // Cash always leads the panel even if tipo were mis-tagged
  const cash = buckets.efectivo.filter((a) => a.nombre === 'Cash')
  const efectivoRest = buckets.efectivo.filter((a) => a.nombre !== 'Cash').sort(sortWithinType)

  const ordered = {
    efectivo: [...cash, ...efectivoRest],
    debito: [...buckets.debito].sort(sortWithinType),
    credito: [...buckets.credito].sort(sortWithinType),
  }

  return TYPE_ORDER.filter((tipo) => ordered[tipo].length > 0).map((tipo) => ({
    tipo,
    label: t(TYPE_LABEL_KEY[tipo]),
    accounts: ordered[tipo],
  }))
})
</script>

<style scoped>
.accounts-panel {
  display: flex;
  flex-direction: column;
  gap: var(--layout-stack);
  width: 100%;
}

.accounts-panel__group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.accounts-panel__heading {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  padding-inline: var(--space-1);
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.accounts-panel__heading::before {
  content: '';
  width: 10px;
  height: 2px;
  border-radius: var(--radius-full);
  background: linear-gradient(
    90deg,
    var(--color-primary),
    color-mix(in srgb, var(--color-accent) 70%, transparent)
  );
  flex-shrink: 0;
}

.accounts-panel__grid {
  display: flex;
  flex-direction: column;
  gap: var(--layout-gap);
  width: 100%;
}

@media (min-width: 1024px) {
  .accounts-panel {
    gap: var(--layout-section-gap);
  }

  .accounts-panel__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--layout-gap);
    align-items: stretch;
  }
}
</style>

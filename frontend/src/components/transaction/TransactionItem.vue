<template>
  <button type="button" class="transaction-item" @click="$emit('select')">
    <IconBadge :type="transactionType" class="transaction-item__badge" />

    <div class="transaction-item__content">
      <div class="transaction-item__row">
        <h3 class="transaction-item__category">{{ item.categoria }}</h3>
        <AmountDisplay
          :amount="item.monto"
          :currency="item.tipo_moneda"
          :type="transactionType"
        />
      </div>
      <p class="transaction-item__account">{{ item.cuenta }}</p>
      <p v-if="item.nota" class="transaction-item__note">{{ item.nota }}</p>
      <div v-if="hasChips" class="transaction-item__chips">
        <AppChip v-if="item.label" :label="item.label" :variant="chipVariant" />
        <AppChip v-if="item.es_recurrente" :label="t('transaction.recurring')" variant="recurring" />
        <AppChip v-if="!item.activo" :label="t('transaction.inactive')" variant="inactive" />
        <AppChip
          v-if="item.porcentaje_interes_anual > 0"
          :label="t('transaction.annualRate', { rate: item.porcentaje_interes_anual })"
          variant="rate"
        />
      </div>
    </div>

    <ion-icon :icon="chevronForwardOutline" class="transaction-item__chevron" />
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonIcon } from '@ionic/vue'
import { chevronForwardOutline } from 'ionicons/icons'
import IconBadge from '@/components/ui/IconBadge.vue'
import AmountDisplay from '@/components/ui/AmountDisplay.vue'
import AppChip from '@/components/ui/AppChip.vue'
import { resolveChipVariant } from '@/utils/format'

const props = defineProps({
  item: { type: Object, required: true },
  transactionType: {
    type: String,
    default: 'expense',
    validator: (v) => ['expense', 'income', 'loan'].includes(v),
  },
})

defineEmits(['select'])

const { t } = useI18n()

const chipVariant = computed(() => resolveChipVariant(props.item.label))

const hasChips = computed(() =>
  props.item.label ||
  props.item.es_recurrente ||
  !props.item.activo ||
  (props.item.porcentaje_interes_anual > 0),
)
</script>

<style scoped>
.transaction-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: var(--layout-touch-target);
  padding: 14px 16px;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--color-border-subtle);
  text-align: left;
  cursor: pointer;
  font-family: inherit;
  color: inherit;
  transition: background var(--duration-fast) var(--ease-out);
}

.transaction-item:active {
  background: var(--color-bg-muted);
}

@media (hover: hover) and (pointer: fine) {
  .transaction-item:hover {
    background: var(--color-bg-muted);
  }
}

.transaction-item__content {
  flex: 1;
  min-width: 0;
}

.transaction-item__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.transaction-item__category {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin: 0;
  letter-spacing: var(--letter-spacing-tight);
}

.transaction-item__account {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 2px 0 0;
}

.transaction-item__note {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin: 2px 0 0;
}

.transaction-item__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.transaction-item__chevron {
  font-size: 16px;
  color: var(--color-text-muted);
  flex-shrink: 0;
}
</style>

<template>
  <ion-page>
    <ion-header class="page-toolbar">
      <ion-toolbar class="page-toolbar__bar">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/home" text="" />
        </ion-buttons>
        <ion-title class="page-toolbar__title">{{ t('detail.title') }}</ion-title>
        <ion-buttons slot="end" class="page-toolbar__actions">
          <ToolbarActions />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content v-if="item" class="detail-page page-container">
      <article class="detail-page__hero">
        <span class="detail-page__type">{{ t(`detail.types.${type}`) }}</span>
        <h1 class="detail-page__category">{{ item.categoria }}</h1>
        <AmountDisplay
          :amount="item.monto"
          :currency="item.tipo_moneda"
          :type="amountType"
          large
        />
      </article>

      <section class="detail-page__section">
        <dl class="detail-page__fields">
          <div v-for="field in baseFields" :key="field.key" class="detail-page__field">
            <dt class="detail-page__label">{{ field.label }}</dt>
            <dd class="detail-page__value">{{ field.value }}</dd>
          </div>
        </dl>
      </section>

      <section v-if="type === 'loans'" class="detail-page__section">
        <h2 class="detail-page__section-title">{{ t('detail.loanSection') }}</h2>
        <dl class="detail-page__fields">
          <div v-for="field in loanFields" :key="field.key" class="detail-page__field">
            <dt class="detail-page__label">{{ field.label }}</dt>
            <dd class="detail-page__value font-mono-amount">{{ field.value }}</dd>
          </div>
        </dl>
      </section>
    </ion-content>

    <ion-content v-else>
      <EmptyState :message="t('common.notFound')" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
} from '@ionic/vue'
import AmountDisplay from '@/components/ui/AmountDisplay.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ToolbarActions from '@/components/layout/ToolbarActions.vue'
import { getItemByTypeAndIndex, useFinances } from '@/composables/useFinances'
import { formatDate, formatRecurrenceFrequency } from '@/utils/format'

const route = useRoute()
const { t } = useI18n()
const { loadData } = useFinances()

const type = computed(() => route.params.type)
const item = computed(() => getItemByTypeAndIndex(type.value, route.params.index))

const amountType = computed(() => {
  if (type.value === 'income') return 'income'
  if (type.value === 'loans') return 'loan'
  return 'expense'
})

const baseFields = computed(() => {
  if (!item.value) return []
  const i = item.value
  return [
    { key: 'account', label: t('detail.account'), value: i.cuenta },
    { key: 'currency', label: t('detail.currency'), value: i.tipo_moneda },
    { key: 'label', label: t('detail.label'), value: i.label || t('common.none') },
    { key: 'note', label: t('detail.note'), value: i.nota || t('common.none') },
    { key: 'issue', label: t('detail.issueDate'), value: formatDate(i.fecha_emision) },
    { key: 'payment', label: t('detail.paymentDate'), value: formatDate(i.fecha_pago) },
    { key: 'due', label: t('detail.dueDate'), value: formatDate(i.fecha_limite) },
    { key: 'recurring', label: t('detail.recurring'), value: i.es_recurrente ? t('common.yes') : t('common.no') },
    ...(i.es_recurrente
      ? [{
          key: 'freq',
          label: t('detail.frequency'),
          value: formatRecurrenceFrequency(
            i.frecuencia_recurrencia,
            t,
            i.intervalo_recurrencia ?? 1,
          ),
        }]
      : []),
    { key: 'active', label: t('detail.active'), value: i.activo ? t('common.yes') : t('common.no') },
  ]
})

const loanFields = computed(() => {
  if (!item.value || type.value !== 'loans') return []
  const i = item.value
  const fields = [
    { key: 'rate', label: t('detail.annualInterest'), value: `${i.porcentaje_interes_anual}%` },
    { key: 'advance', label: t('detail.advanceInterest'), value: `${i.porcentaje_interes_adelanto_cuota}%` },
    { key: 'last', label: t('detail.lastInstallment'), value: i.fecha_ultima_cuota || t('common.none') },
  ]
  if (i.monto_seguro) {
    fields.push({
      key: 'insurance',
      label: t('detail.insurance'),
      value: `${i.monto_seguro.valor}${i.monto_seguro.es_porcentual ? '%' : ` ${i.tipo_moneda}`}`,
    })
  }
  return fields
})

onMounted(loadData)
</script>

<style scoped>
.detail-page {
  padding-top: 16px;
}

.detail-page__hero {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  padding: 24px;
  margin-bottom: 16px;
  text-align: center;
}

.detail-page__type {
  display: inline-block;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-primary);
  margin-bottom: 8px;
}

.detail-page__category {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin: 0 0 12px;
  letter-spacing: var(--letter-spacing-tight);
}

.detail-page__section {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 4px 0;
  margin-bottom: 16px;
}

.detail-page__section-title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  padding: 16px 16px 8px;
  margin: 0;
}

.detail-page__fields {
  margin: 0;
}

.detail-page__field {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border-subtle);
}

.detail-page__field:last-child {
  border-bottom: none;
}

.detail-page__label {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
  flex-shrink: 0;
}

.detail-page__value {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin: 0;
  text-align: right;
}
</style>

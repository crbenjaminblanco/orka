<template>
  <ion-page>
    <PageToolbar :title="t('nav.expenses')" />

    <ion-content :fullscreen="true">
      <PagePeriodFilter :title="t('nav.expenses')" />
      <LoadingState v-if="loading || periodLoading" />
      <TransactionList
        v-else
        :items="filteredExpenses"
        :empty-message="periodEmptyLabel"
        transaction-type="expense"
        route-type="expenses"
      />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonPage, IonContent } from '@ionic/vue'
import PageToolbar from '@/components/layout/PageToolbar.vue'
import PagePeriodFilter from '@/components/layout/PagePeriodFilter.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import TransactionList from '@/components/transaction/TransactionList.vue'
import { useFinances } from '@/composables/useFinances'
import { usePeriodEmptyLabel } from '@/composables/usePeriodFilter'

const { t } = useI18n()
const { filteredExpenses, loading, periodLoading, loadData } = useFinances()
const periodEmptyLabel = usePeriodEmptyLabel()

onMounted(loadData)
</script>

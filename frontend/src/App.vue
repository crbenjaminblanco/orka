<template>
  <ion-app>
    <ion-router-outlet />
  </ion-app>
</template>

<script setup>
import { IonApp, IonRouterOutlet } from '@ionic/vue'
import { useFinanceAutoRefresh } from '@/composables/useFinanceAutoRefresh'

useFinanceAutoRefresh()
</script>

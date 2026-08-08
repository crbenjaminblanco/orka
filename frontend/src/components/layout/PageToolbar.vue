<template>
  <ion-header class="page-toolbar" :class="{ 'page-toolbar--desktop-slim': true }">
    <ion-toolbar class="page-toolbar__bar">
      <div slot="start" class="page-toolbar__brand page-toolbar__brand--mobile">
        <BrandMark size="sm" :show-wordmark="false" />
      </div>
      <ion-title class="page-toolbar__title">{{ title }}</ion-title>
      <ion-buttons slot="end" class="page-toolbar__actions page-toolbar__actions--mobile">
        <ToolbarActions />
        <slot name="actions" />
      </ion-buttons>
    </ion-toolbar>
  </ion-header>
</template>

<script setup>
import { IonHeader, IonToolbar, IonTitle, IonButtons } from '@ionic/vue'
import BrandMark from '@/components/ui/BrandMark.vue'
import ToolbarActions from '@/components/layout/ToolbarActions.vue'

defineProps({
  title: { type: String, required: true },
})
</script>

<style scoped>
.page-toolbar__brand {
  display: flex;
  align-items: center;
  margin-inline-end: 8px;
}

/* Mobile: only the title bar sticks — period lives in content and scrolls away */
@media (min-width: 1024px) {
  .page-toolbar {
    display: none;
  }
}
</style>

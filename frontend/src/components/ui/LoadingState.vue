<template>
  <div class="loading-state flex flex-col items-center justify-center gap-3 py-16">
    <ion-spinner name="crescent" />
    <p class="loading-state__text text-sm text-[var(--color-text-muted)]">
      {{ t('common.loading') }}
    </p>
  </div>
</template>

<script setup>
import { IonSpinner } from '@ionic/vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

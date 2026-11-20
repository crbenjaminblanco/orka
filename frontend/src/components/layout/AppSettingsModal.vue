<template>
  <IonModal
    :is-open="isOpen"
    class="app-settings-modal"
    :class="{ 'app-settings-modal--sheet': sheet }"
    :breakpoints="sheet ? breakpoints : undefined"
    :initial-breakpoint="sheet ? initialBreakpoint : undefined"
    :expand-to-scroll="sheet ? false : undefined"
    :handle="sheet"
    :handle-behavior="sheet ? 'cycle' : undefined"
    @didDismiss="onDismiss"
  >
    <div class="sheet-modal" :class="{ 'sheet-modal--card': !sheet }">
      <header class="sheet-modal__header">
        <div class="sheet-modal__titles">
          <h2 class="sheet-modal__title">{{ t('settings.title') }}</h2>
          <p class="sheet-modal__subtitle">{{ t('settings.subtitle') }}</p>
        </div>
        <button
          type="button"
          class="sheet-modal__done"
          @click="close"
        >
          {{ t('settings.done') }}
        </button>
      </header>

      <div class="sheet-modal__body">
        <AppAppearanceBar />
      </div>
    </div>
  </IonModal>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { IonModal } from '@ionic/vue'
import AppAppearanceBar from '@/components/layout/AppAppearanceBar.vue'

defineProps({
  isOpen: { type: Boolean, default: false },
  /** Bottom sheet on mobile; centered card on desktop when false. */
  sheet: { type: Boolean, default: true },
  breakpoints: {
    type: Array,
    default: () => [0, 0.72, 0.92],
  },
  initialBreakpoint: {
    type: Number,
    default: 0.72,
  },
})

const emit = defineEmits(['update:isOpen'])

const { t } = useI18n()

function close() {
  emit('update:isOpen', false)
}

function onDismiss() {
  emit('update:isOpen', false)
}
</script>

<style scoped>
.sheet-modal--card {
  max-width: 28rem;
  margin-inline: auto;
  padding-block: var(--space-5);
  border-radius: var(--layout-card-radius);
}
</style>

<template>
  <div class="empty-state">
    <div class="empty-state__icon-wrap">
      <ion-icon :icon="icon" class="empty-state__icon" />
    </div>
    <p class="empty-state__text">{{ message }}</p>
  </div>
</template>

<script setup>
import { IonIcon } from '@ionic/vue'
import { alertCircleOutline } from 'ionicons/icons'

defineProps({
  message: { type: String, required: true },
  icon: { default: () => alertCircleOutline },
})
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 48px 16px;
  text-align: center;
  animation: empty-fade var(--duration-normal) var(--ease-out);
}

.empty-state__icon-wrap {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-xl);
  display: grid;
  place-items: center;
  background: var(--color-primary-muted);
  color: var(--color-primary);
  box-shadow: var(--shadow-sm);
}

.empty-state__icon {
  font-size: 28px;
}

.empty-state__text {
  margin: 0;
  max-width: 18rem;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: var(--line-height-normal);
}

@keyframes empty-fade {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .empty-state {
    animation: none;
  }
}
</style>

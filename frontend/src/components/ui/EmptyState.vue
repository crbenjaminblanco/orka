<template>
  <component
    :is="clickable ? 'button' : 'div'"
    class="empty-state"
    :class="{ 'empty-state--clickable': clickable }"
    :type="clickable ? 'button' : undefined"
    @click="onClick"
  >
    <div class="empty-state__icon-wrap">
      <ion-icon :icon="icon" class="empty-state__icon" />
    </div>
    <p class="empty-state__text">{{ message }}</p>
    <span v-if="actionLabel" class="empty-state__action">{{ actionLabel }}</span>
  </component>
</template>

<script setup>
import { IonIcon } from '@ionic/vue'
import { alertCircleOutline } from 'ionicons/icons'

const props = defineProps({
  message: { type: String, required: true },
  icon: { default: () => alertCircleOutline },
  /** Makes the empty state a button that emits `action`. */
  clickable: { type: Boolean, default: false },
  actionLabel: { type: String, default: '' },
})

const emit = defineEmits(['action'])

function onClick() {
  if (!props.clickable) return
  emit('action')
}
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 40px 18px;
  margin: 4px 0 12px;
  text-align: center;
  border: 1px dashed color-mix(in srgb, var(--color-border) 90%, transparent);
  border-radius: 20px;
  background: color-mix(in srgb, var(--color-bg-muted) 55%, transparent);
  animation: empty-fade var(--duration-normal) var(--ease-out);
}

.empty-state--clickable {
  appearance: none;
  width: 100%;
  margin: 4px 0 12px;
  border: 1px dashed color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
  background: color-mix(in srgb, var(--color-primary-muted) 35%, transparent);
  color: inherit;
  font: inherit;
  cursor: pointer;
  border-radius: 20px;
}

.empty-state--clickable:hover .empty-state__text,
.empty-state--clickable:focus-visible .empty-state__text {
  color: var(--color-primary);
}

.empty-state--clickable:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.empty-state__icon-wrap {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--color-primary-muted);
  color: var(--color-primary);
  box-shadow: var(--shadow-sm);
}

.empty-state__icon {
  font-size: var(--font-size-xl);
}

.empty-state__text {
  margin: 0;
  max-width: 18rem;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: var(--line-height-normal);
}

.empty-state__action {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  letter-spacing: var(--letter-spacing-wide);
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

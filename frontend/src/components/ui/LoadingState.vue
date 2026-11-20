<template>
  <div class="loading-state">
    <div class="loading-state__orb" aria-hidden="true">
      <ion-spinner name="crescent" />
    </div>
    <p class="loading-state__text">
      {{ t('common.loading') }}
    </p>
  </div>
</template>

<script setup>
import { IonSpinner } from '@ionic/vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<style scoped>
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-8) var(--space-4);
  margin: var(--space-1) 0 var(--space-3);
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  border-radius: var(--layout-card-radius);
  background:
    radial-gradient(
      ellipse 70% 60% at 50% 0%,
      color-mix(in srgb, var(--color-primary) 10%, transparent),
      transparent 65%
    ),
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-primary-muted) 28%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 55%
    );
  box-shadow:
    0 8px 20px color-mix(in srgb, var(--color-primary) 6%, transparent),
    inset 0 1px 0 color-mix(in srgb, #ffffff 40%, transparent);
}

.loading-state__orb {
  display: grid;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 50%;
  background: color-mix(in srgb, var(--color-primary-muted) 70%, var(--color-bg-elevated));
  color: var(--color-primary);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 40%, transparent);
}

.loading-state__text {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
</style>

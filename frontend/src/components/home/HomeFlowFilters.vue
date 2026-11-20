<template>
  <div
    class="home-flow-filters"
    role="tablist"
    :aria-label="t('home.placeFilter')"
  >
    <span class="home-flow-filters__label">{{ t('home.placeFilterLabel') }}</span>
    <div class="home-flow-filters__chips">
      <button
        v-for="tab in placeTabs"
        :key="tab.id"
        type="button"
        role="tab"
        class="home-flow-filters__chip"
        :class="{ 'home-flow-filters__chip--active': tab.id === place }"
        :aria-selected="tab.id === place"
        @click="$emit('update:place', tab.id)"
      >
        {{ tab.label }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { HOME_PLACE_KEYS } from '@/utils/homeCharts'

defineProps({
  place: { type: String, default: 'all' },
})

defineEmits(['update:place'])

const { t } = useI18n()

/** Always show known groups in fixed order (Ella → Fuerteventura → …), even if empty this period. */
const placeTabs = computed(() => [
  { id: 'all', label: t('home.places.all') },
  ...HOME_PLACE_KEYS.map((id) => ({
    id,
    label: t(`home.places.${id}`),
  })),
])
</script>

<style scoped>
.home-flow-filters {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
}

.home-flow-filters__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  padding-inline: 2px;
}

.home-flow-filters__chips {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  overflow-x: auto;
  padding: 2px;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-x;
}

.home-flow-filters__chips::-webkit-scrollbar {
  display: none;
}

.home-flow-filters__chip {
  appearance: none;
  flex: 0 0 auto;
  border: 1px solid var(--color-border-subtle);
  background: color-mix(in srgb, var(--color-bg-muted) 55%, var(--color-bg-elevated));
  color: var(--color-text-secondary);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  min-height: var(--layout-touch-target);
  padding: 0 14px;
  border-radius: var(--radius-full);
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.home-flow-filters__chip:active {
  transform: scale(0.97);
}

.home-flow-filters__chip--active {
  background: color-mix(in srgb, var(--color-primary-muted) 88%, var(--color-bg-elevated));
  border-color: color-mix(in srgb, var(--color-primary) 30%, var(--color-border));
  color: var(--color-primary);
  box-shadow:
    0 6px 14px color-mix(in srgb, var(--color-primary) 14%, transparent),
    var(--shadow-sm);
}
</style>

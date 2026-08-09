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

/** Always show known groups in fixed order (Ella → Avalon → …), even if empty this period. */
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
  gap: 8px;
  max-width: 100%;
  overflow-x: auto;
  padding: 2px 2px 6px;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.home-flow-filters__chips::-webkit-scrollbar {
  display: none;
}

.home-flow-filters__chip {
  appearance: none;
  flex: 0 0 auto;
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  background: color-mix(in srgb, var(--color-bg-elevated) 92%, transparent);
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  min-height: 34px;
  padding: 6px 14px;
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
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
  border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
  color: var(--color-primary);
  box-shadow:
    0 6px 14px color-mix(in srgb, var(--color-primary) 12%, transparent),
    var(--shadow-sm);
}
</style>

<template>
  <div class="page-period" :class="{ 'page-period--home': isHome }">
    <div class="page-period__inner layout-inline">
      <div v-if="title" class="page-period__heading">
        <h1 class="page-period__title">{{ title }}</h1>
      </div>

      <!-- Mobile: open period sheet (finance tabs only) -->
      <div v-if="!isHome && !isDesktop" class="page-period__mobile">
        <button
          id="period-filter-tabs"
          type="button"
          class="page-period__open"
          :aria-expanded="filtersOpen"
          :aria-haspopup="true"
          :aria-label="periodButtonAria"
          @click="filtersOpen = true"
        >
          <span class="page-period__open-icon" aria-hidden="true">
            <ion-icon :icon="optionsOutline" />
          </span>

          <span class="page-period__open-copy">
            <span class="page-period__open-eyebrow">{{ periodButtonEyebrow }}</span>
            <span class="page-period__open-period">{{ periodLabel }}</span>
          </span>

          <span class="page-period__open-meta">
            <ion-icon
              class="page-period__open-chevron"
              :icon="chevronForwardOutline"
              aria-hidden="true"
            />
          </span>
        </button>
      </div>

      <!-- Desktop: inline panel -->
      <div v-else-if="!isHome" class="page-period__panel">
        <div id="period-filter-tabs" tabindex="-1">
          <PeriodFilterBar />
        </div>
      </div>

      <div v-if="$slots.prefilter" class="page-period__prefilter">
        <slot name="prefilter" />
      </div>
    </div>

    <IonModal
      v-if="!isHome && !isDesktop"
      :is-open="filtersOpen"
      class="page-period-modal"
      :breakpoints="[0, 0.55, 0.85]"
      :initial-breakpoint="0.55"
      :expand-to-scroll="false"
      handle
      handle-behavior="cycle"
      @didDismiss="filtersOpen = false"
    >
      <div class="sheet-modal">
        <header class="sheet-modal__header">
          <div class="sheet-modal__titles">
            <h2 class="sheet-modal__title">
              {{ t('filter.filtersTitle') }}
            </h2>
            <p class="sheet-modal__subtitle">{{ periodLabel }}</p>
          </div>
          <button
            type="button"
            class="sheet-modal__done"
            @click="filtersOpen = false"
          >
            {{ t('filter.filtersDone') }}
          </button>
        </header>

        <div class="sheet-modal__body">
          <PeriodFilterBar />
        </div>
      </div>
    </IonModal>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonModal, IonIcon } from '@ionic/vue'
import { chevronForwardOutline, optionsOutline } from 'ionicons/icons'
import PeriodFilterBar from '@/components/layout/PeriodFilterBar.vue'
import {
  periodFiltersOpen,
  usePeriodFilter,
} from '@/composables/usePeriodFilter'
import { formatPeriodLabel } from '@/utils/dateFilter'
import { DESKTOP_SHELL_MQ } from '@/constants/breakpoints'

const props = defineProps({
  /** In-content page title (mobile app shell has no sticky header). */
  title: { type: String, default: '' },
  /**
   * home: title → (slot); no period (portfolio hubs ignore it)
   * default: title → period
   */
  variant: {
    type: String,
    default: 'default',
    validator: (v) => ['default', 'home'].includes(v),
  },
})

const { t, locale } = useI18n()
const { filter } = usePeriodFilter()

const filtersOpen = periodFiltersOpen
const isHome = computed(() => props.variant === 'home')
const isDesktop = ref(
  typeof window !== 'undefined' ? window.matchMedia(DESKTOP_SHELL_MQ).matches : false,
)

let mediaQuery = null

function syncDesktop(event) {
  isDesktop.value = event.matches
  if (event.matches) filtersOpen.value = false
}

onMounted(() => {
  mediaQuery = window.matchMedia(DESKTOP_SHELL_MQ)
  isDesktop.value = mediaQuery.matches
  mediaQuery.addEventListener('change', syncDesktop)
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', syncDesktop)
})

const periodLabel = computed(() =>
  formatPeriodLabel(filter, locale.value, t),
)

const periodButtonEyebrow = computed(() => t('filter.filtersTitle'))

const periodButtonAria = computed(
  () => `${periodButtonEyebrow.value}: ${periodLabel.value}`,
)
</script>

<style scoped>
.page-period {
  position: static;
  z-index: auto;
  padding: var(--space-3) 0 var(--space-3);
  margin: 0;
  background: transparent;
}

.page-period__heading {
  margin-bottom: var(--space-3);
  padding-inline: 2px;
}

.page-period__title {
  margin: 0;
  font-size: var(--font-size-page-title);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  line-height: var(--line-height-tight);
}

.page-period__prefilter {
  display: flex;
  flex-direction: column;
  gap: var(--layout-stack);
  margin-top: var(--layout-stack);
}

.page-period__mobile {
  position: relative;
}

.page-period__open {
  appearance: none;
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  box-sizing: border-box;
  min-height: var(--layout-touch-target);
  padding: var(--space-2) var(--space-3) var(--space-2) var(--space-2);
  border: 1px solid color-mix(in srgb, var(--color-primary) 14%, var(--color-border-subtle));
  border-radius: var(--layout-card-radius);
  background:
    radial-gradient(
      ellipse 90% 80% at 100% 0%,
      color-mix(in srgb, var(--color-primary) 12%, transparent),
      transparent 55%
    ),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--color-primary-muted) 50%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 55%
    );
  box-shadow:
    0 8px 20px color-mix(in srgb, var(--color-primary) 8%, transparent),
    var(--shadow-sm);
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition:
    transform var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.page-period__open::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 50%, transparent);
  opacity: 0.5;
}

.page-period__open:active {
  transform: scale(0.985);
}

@media (hover: hover) and (pointer: fine) {
  .page-period__open:hover {
    transform: translateY(-1px);
    border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
    box-shadow:
      0 14px 28px color-mix(in srgb, var(--color-primary) 12%, transparent),
      var(--shadow-md);
  }
}

.page-period__open:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

.page-period__open.period-filter--flash {
  border-color: color-mix(in srgb, var(--color-primary) 45%, var(--color-border));
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--color-primary) 22%, transparent),
    0 10px 28px color-mix(in srgb, var(--color-primary) 10%, transparent);
}

.page-period__open-icon {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: var(--layout-icon-size);
  height: var(--layout-icon-size);
  flex-shrink: 0;
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary-muted) 80%, var(--color-bg-elevated));
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 40%, transparent);
}

.page-period__open-copy {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  flex: 1 1 auto;
}

.page-period__open-eyebrow {
  display: none;
}

.page-period__open-period {
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  text-transform: capitalize;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-period__open-meta {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.page-period__open-chevron {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  opacity: 0.55;
}

.page-period__panel {
  box-sizing: border-box;
  padding: var(--space-3) var(--layout-card-padding);
  margin: 0;
  background:
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-primary-muted) 40%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 52%
    );
  border: 1px solid color-mix(in srgb, var(--color-primary) 12%, var(--color-border-subtle));
  border-radius: var(--layout-card-radius);
  box-shadow:
    0 10px 24px color-mix(in srgb, var(--color-primary) 8%, transparent),
    var(--shadow-sm);
}

.page-period__panel :deep(.period-filter) {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--layout-gap);
  min-height: var(--layout-control-height);
  padding: 0;
  margin: 0;
  background: transparent;
  border: none;
  box-shadow: none;
}

.page-period__panel :deep(.period-filter__segment) {
  flex: 1 1 auto;
  max-width: 36rem;
  margin-bottom: 0;
}

.page-period__panel :deep(.period-filter__nav) {
  flex: 0 0 auto;
  width: 18rem;
  min-width: 18rem;
}

.sheet-modal__body :deep(.period-filter) {
  padding: 0;
}

@media (min-width: 1024px) {
  .page-period {
    padding: var(--space-6) 0 var(--space-4);
  }

  .page-period__heading {
    margin-bottom: var(--space-4);
  }

  .page-period__title {
    font-size: var(--font-size-3xl);
  }

  .page-period__prefilter {
    margin-top: var(--space-4);
    gap: var(--layout-stack);
  }
}
</style>

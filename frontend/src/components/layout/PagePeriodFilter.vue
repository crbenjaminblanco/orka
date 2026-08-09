<template>
  <div class="page-period">
    <div class="page-period__inner layout-inline">
      <div v-if="title" class="page-period__heading">
        <h1 class="page-period__title">{{ title }}</h1>
      </div>

      <!-- Mobile: compact summary + sheet -->
      <div v-if="!isDesktop" class="page-period__mobile">
        <button
          id="period-filter-tabs"
          type="button"
          class="page-period__open"
          :aria-expanded="filtersOpen"
          :aria-haspopup="true"
          :aria-label="`${t('filter.filtersTitle')}: ${summaryLabel}`"
          @click="filtersOpen = true"
        >
          <span class="page-period__open-icon" aria-hidden="true">
            <ion-icon :icon="optionsOutline" />
          </span>

          <span class="page-period__open-copy">
            <span class="page-period__open-eyebrow">{{ t('filter.filtersTitle') }}</span>
            <span class="page-period__open-period">{{ periodLabel }}</span>
          </span>

          <span class="page-period__open-meta">
            <span class="page-period__open-currency">{{ currencyLabel }}</span>
            <ion-icon
              class="page-period__open-chevron"
              :icon="chevronForwardOutline"
              aria-hidden="true"
            />
          </span>
        </button>
      </div>

      <!-- Desktop: inline panel -->
      <div v-else class="page-period__panel">
        <div id="period-filter-tabs" tabindex="-1">
          <PeriodFilterBar />
        </div>
        <CurrencyFilterBar />
        <FxRatePair class="page-period__fx" />
      </div>
    </div>

    <IonModal
      v-if="!isDesktop"
      :is-open="filtersOpen"
      class="page-period-modal"
      :breakpoints="[0, 0.78, 1]"
      :initial-breakpoint="0.78"
      :expand-to-scroll="false"
      handle
      handle-behavior="cycle"
      @didDismiss="filtersOpen = false"
    >
      <div class="page-period-modal__sheet">
        <header class="page-period-modal__header">
          <div class="page-period-modal__titles">
            <h2 class="page-period-modal__title">{{ t('filter.filtersTitle') }}</h2>
            <p class="page-period-modal__subtitle">{{ summaryLabel }}</p>
          </div>
          <button
            type="button"
            class="page-period-modal__done"
            @click="filtersOpen = false"
          >
            {{ t('filter.filtersDone') }}
          </button>
        </header>

        <div class="page-period-modal__body">
          <PeriodFilterBar />
          <CurrencyFilterBar />
          <FxRatePair class="page-period__fx" />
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
import CurrencyFilterBar from '@/components/layout/CurrencyFilterBar.vue'
import FxRatePair from '@/components/home/FxRatePair.vue'
import {
  CURRENCY_FILTER_TOTAL,
  useCurrencyFilter,
} from '@/composables/useCurrencyFilter'
import {
  periodFiltersOpen,
  usePeriodFilter,
} from '@/composables/usePeriodFilter'
import { formatPeriodLabel } from '@/utils/dateFilter'

defineProps({
  /** In-content page title (mobile app shell has no sticky header). */
  title: { type: String, default: '' },
})

const { t, locale } = useI18n()
const { filter } = usePeriodFilter()
const { currencyTab } = useCurrencyFilter()

const filtersOpen = periodFiltersOpen
const isDesktop = ref(
  typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false,
)

let mediaQuery = null

function syncDesktop(event) {
  isDesktop.value = event.matches
  if (event.matches) filtersOpen.value = false
}

onMounted(() => {
  mediaQuery = window.matchMedia('(min-width: 1024px)')
  isDesktop.value = mediaQuery.matches
  mediaQuery.addEventListener('change', syncDesktop)
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', syncDesktop)
})

const periodLabel = computed(() =>
  formatPeriodLabel(filter, locale.value, t),
)

const currencyLabel = computed(() => {
  if (currencyTab.value === CURRENCY_FILTER_TOTAL) return t('home.fxCombined')
  return currencyTab.value
})

const summaryLabel = computed(
  () => `${periodLabel.value} · ${currencyLabel.value}`,
)
</script>

<style scoped>
.page-period {
  position: static;
  z-index: auto;
  padding: 12px 0 14px;
  margin: 0;
  background: transparent;
}

.page-period__heading {
  margin-bottom: 12px;
  padding-inline: 2px;
}

.page-period__title {
  margin: 0;
  font-size: clamp(1.65rem, 6.2vw, 2rem);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  line-height: var(--line-height-tight);
}

.page-period__mobile {
  position: relative;
}

.page-period__open {
  appearance: none;
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  min-height: 56px;
  padding: 10px 12px 10px 10px;
  border: 1px solid color-mix(in srgb, var(--color-border) 70%, transparent);
  border-radius: 999px;
  background:
    linear-gradient(
      120deg,
      color-mix(in srgb, var(--color-bg-elevated) 92%, transparent),
      color-mix(in srgb, var(--color-primary-muted) 28%, var(--color-bg-elevated)) 100%
    );
  box-shadow:
    0 10px 28px color-mix(in srgb, var(--color-primary) 8%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--color-bg-elevated) 70%, transparent);
  backdrop-filter: blur(18px) saturate(1.35);
  -webkit-backdrop-filter: blur(18px) saturate(1.35);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition:
    transform var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.page-period__open::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 42%;
  background: radial-gradient(
    circle at 20% 50%,
    color-mix(in srgb, var(--color-accent) 18%, transparent),
    transparent 70%
  );
  pointer-events: none;
}

.page-period__open:active {
  transform: scale(0.985);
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
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 50%;
  font-size: 1.05rem;
  color: var(--color-text-inverse);
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--color-primary) 82%, var(--color-accent)),
      var(--color-primary)
    );
  box-shadow:
    0 6px 14px color-mix(in srgb, var(--color-primary) 28%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--color-bg-elevated) 35%, transparent);
}

.page-period__open-copy {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1 1 auto;
}

.page-period__open-eyebrow {
  font-size: 10px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.page-period__open-period {
  font-size: var(--font-size-sm);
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
  gap: 6px;
  flex-shrink: 0;
}

.page-period__open-currency {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: var(--radius-full);
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-primary);
  background: color-mix(in srgb, var(--color-bg-elevated) 88%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-primary) 18%, var(--color-border));
  box-shadow: var(--shadow-sm);
}

.page-period__open-chevron {
  font-size: 14px;
  color: var(--color-text-muted);
  opacity: 0.55;
}

.page-period__panel {
  box-sizing: border-box;
  padding: 12px var(--layout-card-padding) 14px;
  margin: 0;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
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

.page-period__panel :deep(.currency-filter) {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border-subtle);
}

.page-period__panel :deep(.page-period__fx),
.page-period__panel .page-period__fx {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border-subtle);
}

.page-period-modal__sheet {
  box-sizing: border-box;
  height: 100%;
  padding: 8px 18px calc(24px + env(safe-area-inset-bottom, 0px));
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-primary-muted) 40%, transparent),
      transparent 32%
    ),
    var(--color-bg-elevated);
  color: var(--color-text);
  overflow: auto;
}

.page-period-modal__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.page-period-modal__title {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
}

.page-period-modal__subtitle {
  margin: 4px 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-transform: capitalize;
}

.page-period-modal__done {
  appearance: none;
  flex-shrink: 0;
  border: none;
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--color-primary) 82%, var(--color-accent)),
      var(--color-primary)
    );
  color: var(--color-text-inverse);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  min-height: var(--layout-control-height);
  padding: 8px 16px;
  border-radius: var(--radius-full);
  cursor: pointer;
  box-shadow: 0 6px 14px color-mix(in srgb, var(--color-primary) 24%, transparent);
}

.page-period-modal__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 14px;
  border: 1px solid var(--color-border-subtle);
  border-radius: 22px;
  background: color-mix(in srgb, var(--color-bg-muted) 40%, var(--color-bg-elevated));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--color-bg-elevated) 55%, transparent);
}

.page-period-modal__body :deep(.period-filter) {
  padding: 0;
}

.page-period-modal__body :deep(.currency-filter) {
  padding-top: 12px;
  border-top: 1px solid var(--color-border-subtle);
}

.page-period-modal__body :deep(.page-period__fx),
.page-period-modal__body .page-period__fx {
  padding-top: 4px;
}

@media (min-width: 1024px) {
  .page-period {
    padding: 28px 0 16px;
  }

  .page-period__heading {
    margin-bottom: 16px;
  }

  .page-period__title {
    font-size: var(--font-size-3xl);
  }
}
</style>

<style>
ion-modal.page-period-modal {
  --background: var(--color-bg-elevated);
  --backdrop-opacity: 0.48;
}

ion-modal.page-period-modal::part(content) {
  border-radius: 24px 24px 0 0;
  box-shadow: 0 -12px 40px color-mix(in srgb, var(--color-primary) 14%, transparent);
}
</style>

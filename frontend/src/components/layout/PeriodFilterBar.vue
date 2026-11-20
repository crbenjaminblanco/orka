<template>
  <div class="period-filter" tabindex="-1">
    <ion-segment
      :key="periodFilterResetToken"
      :value="filter.granularity"
      scrollable
      mode="ios"
      class="period-filter__segment"
      @ion-change="onGranularityChange"
    >
      <ion-segment-button value="day">
        <ion-label>{{ t('filter.day') }}</ion-label>
      </ion-segment-button>
      <ion-segment-button value="week">
        <ion-label>{{ t('filter.week') }}</ion-label>
      </ion-segment-button>
      <ion-segment-button value="month">
        <ion-label>{{ t('filter.month') }}</ion-label>
      </ion-segment-button>
      <ion-segment-button value="quarter">
        <ion-label>{{ t('filter.quarter') }}</ion-label>
      </ion-segment-button>
      <ion-segment-button value="year">
        <ion-label>{{ t('filter.year') }}</ion-label>
      </ion-segment-button>
    </ion-segment>

    <div class="period-filter__nav">
      <ion-button
        fill="clear"
        size="small"
        class="period-filter__nav-btn"
        :aria-label="t('filter.prev')"
        @click="goPrev"
      >
        <ion-icon slot="icon-only" :icon="chevronBackOutline" />
      </ion-button>

      <button
        :id="pickerTriggerId"
        type="button"
        class="period-filter__label"
        :aria-expanded="pickerOpen"
        :aria-haspopup="true"
        :aria-label="t('filter.pickPeriod')"
        @click="pickerOpen = true"
      >
        <span class="period-filter__label-text">{{ periodLabel }}</span>
      </button>

      <ion-button
        fill="clear"
        size="small"
        class="period-filter__nav-btn"
        :aria-label="t('filter.next')"
        @click="goNext"
      >
        <ion-icon slot="icon-only" :icon="chevronForwardOutline" />
      </ion-button>
    </div>

    <PeriodDatePicker
      v-model:is-open="pickerOpen"
      :trigger-id="pickerTriggerId"
    />
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonButton,
  IonIcon,
} from '@ionic/vue'
import { chevronBackOutline, chevronForwardOutline } from 'ionicons/icons'
import PeriodDatePicker from '@/components/layout/PeriodDatePicker.vue'
import { usePeriodFilter } from '@/composables/usePeriodFilter'
import { formatPeriodLabel } from '@/utils/dateFilter'

const pickerTriggerId = 'period-filter-date-trigger'

const { t, locale } = useI18n()
const {
  filter,
  resetToken: periodFilterResetToken,
  setGranularity,
  goPrev,
  goNext,
} = usePeriodFilter()

const segmentInteractive = ref(false)
const pickerOpen = ref(false)

const periodLabel = computed(() =>
  formatPeriodLabel(filter, locale.value, t),
)

onMounted(() => {
  nextTick(() => {
    segmentInteractive.value = true
  })
})

function onGranularityChange(event) {
  if (!segmentInteractive.value) return

  const value = event.detail.value
  if (!value || value === filter.granularity) return

  setGranularity(value)
  pickerOpen.value = false
}
</script>

<style scoped>
.period-filter {
  width: 100%;
  padding: 4px 0 8px;
  box-sizing: border-box;
  border-radius: var(--radius-lg);
  outline: none;
  transition: box-shadow var(--duration-normal) var(--ease-out);
}

.period-filter--flash {
  box-shadow: 0 0 0 2px var(--color-primary);
}

.period-filter__segment {
  margin-bottom: 10px;
  min-height: var(--layout-control-height);
  --background: color-mix(in srgb, var(--color-primary-muted) 28%, var(--color-bg-muted));
  border: 1px solid color-mix(in srgb, var(--color-primary) 8%, var(--color-border-subtle));
  border-radius: var(--radius-full);
  padding: 3px;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 35%, transparent);
}

.period-filter__segment ion-segment-button {
  --padding-start: 10px;
  --padding-end: 10px;
  --indicator-box-shadow: var(--shadow-sm);
  min-height: calc(var(--layout-control-height) - 6px);
  letter-spacing: var(--letter-spacing-wide);
}

.period-filter__nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-height: var(--layout-control-height);
  padding: 3px;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-primary-muted) 32%, var(--color-bg-muted)) 0%,
      var(--color-bg-muted) 100%
    );
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border));
  border-radius: var(--radius-full);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 35%, transparent);
}

.period-filter__nav-btn {
  --padding-start: 8px;
  --padding-end: 8px;
  --color: var(--color-text-muted);
  --border-radius: var(--radius-full);
  min-width: var(--layout-control-height);
  margin: 0;
}

.period-filter__label {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  text-align: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  text-transform: capitalize;
  line-height: var(--line-height-snug);
  background: transparent;
  border: 1px solid transparent;
  min-height: calc(var(--layout-control-height) - 6px);
  padding: 6px 12px;
  cursor: pointer;
  border-radius: var(--radius-full);
  transition:
    background var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.period-filter__label-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.period-filter__label:hover,
.period-filter__label[aria-expanded='true'] {
  color: var(--color-primary);
  background: var(--color-primary-muted);
  border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
}

.period-filter__label:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

@media (min-width: 1024px) {
  .period-filter {
    padding: 0;
  }

  .period-filter__segment {
    margin-bottom: 0;
  }

  .period-filter__nav {
    width: 100%;
  }
}
</style>

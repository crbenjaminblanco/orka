<template>
  <div class="period-filter">
    <ion-segment
      :key="periodFilterResetToken"
      :value="filter.granularity"
      scrollable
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
      <ion-button fill="clear" size="small" :aria-label="t('filter.prev')" @click="goPrev">
        <ion-icon slot="icon-only" :icon="chevronBackOutline" />
      </ion-button>
      <button type="button" class="period-filter__label" @click="resetToNow">
        {{ periodLabel }}
      </button>
      <ion-button fill="clear" size="small" :aria-label="t('filter.next')" @click="goNext">
        <ion-icon slot="icon-only" :icon="chevronForwardOutline" />
      </ion-button>
    </div>
    <p v-if="showHint" class="period-filter__hint">{{ t('filter.todayHint') }}</p>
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
import { periodFilterResetToken, usePeriodFilter } from '@/composables/usePeriodFilter'
import { formatPeriodLabel } from '@/utils/dateFilter'

defineProps({
  showHint: { type: Boolean, default: true },
})

const { t, locale } = useI18n()
const { filter, setGranularity, goPrev, goNext, resetToNow } = usePeriodFilter()

const segmentInteractive = ref(false)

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
}
</script>

<style scoped>
.period-filter {
  width: 100%;
  padding: 4px 0 8px;
  box-sizing: border-box;
}

.period-filter__segment {
  margin-bottom: 8px;
  --background: var(--color-bg-muted);
}

.period-filter__nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.period-filter__label {
  flex: 1;
  text-align: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  text-transform: capitalize;
  line-height: var(--line-height-snug);
  background: none;
  border: none;
  padding: 8px 4px;
  cursor: pointer;
  border-radius: var(--radius-md);
  transition: background var(--duration-fast) var(--ease-out);
}

.period-filter__label:hover {
  color: var(--color-primary);
  background: var(--color-primary-muted);
}

.period-filter__label:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

.period-filter__hint {
  margin: 4px 0 0;
  text-align: center;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.period-filter__nav ion-button {
  --color: var(--color-text-muted);
  flex-shrink: 0;
  --border-radius: var(--radius-full);
}

@media (min-width: 1024px) {
  .period-filter {
    padding: 0;
  }

  .period-filter__nav {
    background: var(--color-bg-muted);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);
    padding: 2px 8px;
  }
}
</style>

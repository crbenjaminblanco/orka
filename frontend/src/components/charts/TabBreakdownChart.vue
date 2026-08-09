<template>
  <article class="tab-chart">
    <header class="tab-chart__header">
      <div class="tab-chart__titles">
        <h2 class="tab-chart__title">{{ title }}</h2>
        <p v-if="subtitle" class="tab-chart__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.modes" class="tab-chart__modes">
        <slot name="modes" />
      </div>
    </header>

    <EmptyState
      v-if="!hasData"
      class="tab-chart__empty"
      :message="emptyMessage"
      :icon="calendarOutline"
    />

    <template v-else>
      <div class="tab-chart__hero">
        <span class="tab-chart__hero-label">{{ centerLabel }}</span>
        <p class="tab-chart__hero-value font-mono-amount">
          {{ formatAmountCompact(total, currency) }}
        </p>
      </div>

      <div class="tab-chart__body">
        <div class="tab-chart__ring-wrap" aria-hidden="true">
          <svg class="tab-chart__ring" viewBox="0 0 120 120">
            <circle
              class="tab-chart__track"
              cx="60"
              cy="60"
              :r="radius"
              fill="none"
              :stroke-width="stroke"
            />
            <circle
              v-for="seg in ringSegments"
              :key="seg.key"
              class="tab-chart__arc"
              :class="`tab-chart__arc--${seg.tone}`"
              cx="60"
              cy="60"
              :r="radius"
              fill="none"
              :stroke-width="stroke"
              :stroke-dasharray="seg.dash"
              :stroke-dashoffset="seg.offset"
              stroke-linecap="round"
            />
          </svg>
        </div>

        <div class="tab-chart__legend-wrap">
          <ul class="tab-chart__legend">
            <li v-for="item in visibleSegments" :key="item.key" class="tab-chart__legend-item">
              <div class="tab-chart__legend-meta">
                <span class="tab-chart__dot" :class="`tab-chart__dot--${item.tone}`" />
                <span class="tab-chart__legend-label">{{ item.label }}</span>
                <span class="tab-chart__legend-value font-mono-amount">
                  {{ formatAmountCompact(item.value, currency) }}
                </span>
              </div>
              <div class="tab-chart__track-bar" role="presentation">
                <div
                  class="tab-chart__fill"
                  :class="`tab-chart__fill--${item.tone}`"
                  :style="{ width: `${segPct(item.value)}%` }"
                />
              </div>
              <span class="tab-chart__legend-pct">{{ item.pct }}%</span>
            </li>
          </ul>

          <button
            v-if="canToggle"
            type="button"
            class="tab-chart__more"
            @click="expanded = !expanded"
          >
            {{ expanded ? t('common.viewLess') : t('common.viewMore', { count: hidden }) }}
          </button>
        </div>
      </div>
    </template>
  </article>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { calendarOutline } from 'ionicons/icons'
import EmptyState from '@/components/ui/EmptyState.vue'
import { formatAmountCompact } from '@/utils/format'

const PREVIEW = 3

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  centerLabel: { type: String, default: '' },
  emptyMessage: { type: String, required: true },
  segments: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  currency: { type: String, default: 'CRC' },
})

const { t } = useI18n()
const expanded = ref(false)

const radius = 44
const stroke = 14
const circumference = 2 * Math.PI * radius

const hasData = computed(() => props.total > 0 && props.segments.length > 0)

const canToggle = computed(() => props.segments.length > PREVIEW)
const hidden = computed(() => Math.max(0, props.segments.length - PREVIEW))
const visibleSegments = computed(() =>
  expanded.value ? props.segments : props.segments.slice(0, PREVIEW),
)

watch(
  () => props.segments.map((s) => s.key).join('|'),
  () => {
    expanded.value = false
  },
)

const ringSegments = computed(() => {
  let cursor = 0
  return props.segments.map((s) => {
    const len = props.total > 0 ? (s.value / props.total) * circumference : 0
    const seg = {
      key: s.key,
      tone: s.tone || 'neutral',
      dash: `${len} ${circumference - len}`,
      offset: -cursor,
    }
    cursor += len
    return seg
  })
})

function segPct(value) {
  if (props.total <= 0) return 0
  return Math.min(100, Math.round((Math.max(0, value) / props.total) * 1000) / 10)
}
</script>

<style scoped>
.tab-chart {
  box-sizing: border-box;
  background:
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-primary-muted) 62%, var(--color-bg-elevated)),
      var(--color-bg-elevated) 48%
    );
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  border-radius: 24px;
  box-shadow:
    0 14px 32px color-mix(in srgb, var(--color-primary) 8%, transparent),
    var(--shadow-md);
  padding: 16px 14px 14px;
  margin-bottom: 14px;
  animation: tab-chart-rise var(--duration-normal) var(--ease-out);
}

.tab-chart__header {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 12px;
}

.tab-chart__title {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.tab-chart__subtitle {
  margin: 4px 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.tab-chart__modes {
  min-width: 0;
}

.tab-chart__empty {
  padding: 8px 0 4px;
}

.tab-chart__hero {
  margin-bottom: 14px;
  padding: 12px 14px;
  border-radius: 18px;
  background: color-mix(in srgb, var(--color-bg-elevated) 90%, transparent);
  border: 1px solid var(--color-border-subtle);
  box-shadow: var(--shadow-sm);
}

.tab-chart__hero-label {
  display: block;
  font-size: 10px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.tab-chart__hero-value {
  margin: 4px 0 0;
  font-size: clamp(1.35rem, 6vw, 1.75rem);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  line-height: 1.1;
}

.tab-chart__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.tab-chart__ring-wrap {
  display: block;
  width: 7.25rem;
  flex-shrink: 0;
  aspect-ratio: 1;
  margin-inline: auto;
}

.tab-chart__ring {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.tab-chart__track {
  stroke: var(--color-bg-inset);
}

.tab-chart__arc {
  transition: stroke-dasharray var(--duration-normal) var(--ease-out);
}

.tab-chart__arc--must { stroke: var(--color-expense); }
.tab-chart__arc--need { stroke: var(--color-loan); }
.tab-chart__arc--want { stroke: var(--color-tag-location); }
.tab-chart__arc--income,
.tab-chart__arc--salary { stroke: var(--color-income); }
.tab-chart__arc--aguinaldo { stroke: var(--color-accent); }
.tab-chart__arc--loan,
.tab-chart__arc--extra { stroke: var(--color-loan); }
.tab-chart__arc--mortgage { stroke: var(--color-primary); }
.tab-chart__arc--zero { stroke: var(--color-income); }
.tab-chart__arc--neutral { stroke: var(--color-text-muted); }
.tab-chart__arc--housing { stroke: var(--color-primary); }
.tab-chart__arc--utilities { stroke: var(--color-warning); }
.tab-chart__arc--transport { stroke: var(--color-loan); }
.tab-chart__arc--wellness { stroke: var(--color-tag-location); }
.tab-chart__arc--protection { stroke: var(--color-expense); }
.tab-chart__arc--subscriptions { stroke: var(--color-accent); }
.tab-chart__arc--lifestyle { stroke: var(--color-income); }
.tab-chart__arc--other { stroke: var(--color-text-muted); }

.tab-chart__legend-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  width: 100%;
  flex: 1;
}

.tab-chart__legend {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tab-chart__legend-item {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-areas:
    'meta meta'
    'bar pct';
  gap: 6px 10px;
  align-items: center;
}

.tab-chart__legend-meta {
  grid-area: meta;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.tab-chart__legend-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tab-chart__legend-value {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.tab-chart__legend-pct {
  grid-area: pct;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
  min-width: 2.25rem;
  text-align: right;
}

.tab-chart__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  flex-shrink: 0;
  background: var(--color-text-muted);
}

.tab-chart__dot--must { background: var(--color-expense); }
.tab-chart__dot--need { background: var(--color-loan); }
.tab-chart__dot--want { background: var(--color-tag-location); }
.tab-chart__dot--income,
.tab-chart__dot--salary { background: var(--color-income); }
.tab-chart__dot--aguinaldo { background: var(--color-accent); }
.tab-chart__dot--loan,
.tab-chart__dot--extra { background: var(--color-loan); }
.tab-chart__dot--mortgage { background: var(--color-primary); }
.tab-chart__dot--zero { background: var(--color-income); }
.tab-chart__dot--housing { background: var(--color-primary); }
.tab-chart__dot--utilities { background: var(--color-warning); }
.tab-chart__dot--transport { background: var(--color-loan); }
.tab-chart__dot--wellness { background: var(--color-tag-location); }
.tab-chart__dot--protection { background: var(--color-expense); }
.tab-chart__dot--subscriptions { background: var(--color-accent); }
.tab-chart__dot--lifestyle { background: var(--color-income); }

.tab-chart__track-bar {
  grid-area: bar;
  height: 10px;
  border-radius: var(--radius-full);
  background: var(--color-bg-inset);
  overflow: hidden;
}

.tab-chart__fill {
  height: 100%;
  border-radius: var(--radius-full);
  background: var(--color-text-muted);
  transition: width var(--duration-normal) var(--ease-out);
}

.tab-chart__fill--must { background: var(--color-expense); }
.tab-chart__fill--need { background: var(--color-loan); }
.tab-chart__fill--want { background: var(--color-tag-location); }
.tab-chart__fill--income,
.tab-chart__fill--salary { background: var(--color-income); }
.tab-chart__fill--aguinaldo { background: var(--color-accent); }
.tab-chart__fill--loan,
.tab-chart__fill--extra { background: var(--color-loan); }
.tab-chart__fill--mortgage { background: var(--color-primary); }
.tab-chart__fill--zero { background: var(--color-income); }
.tab-chart__fill--housing { background: var(--color-primary); }
.tab-chart__fill--utilities { background: var(--color-warning); }
.tab-chart__fill--transport { background: var(--color-loan); }
.tab-chart__fill--wellness { background: var(--color-tag-location); }
.tab-chart__fill--protection { background: var(--color-expense); }
.tab-chart__fill--subscriptions { background: var(--color-accent); }
.tab-chart__fill--lifestyle { background: var(--color-income); }

.tab-chart__more {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-top: 4px;
  min-height: 36px;
  padding: 6px 12px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 16%, var(--color-border));
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--color-primary-muted) 70%, var(--color-bg-elevated));
  color: var(--color-primary);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out);
}

.tab-chart__more:active {
  transform: scale(0.98);
}

@media (min-width: 640px) {
  .tab-chart {
    padding: 18px 18px 16px;
  }

  .tab-chart__ring-wrap {
    width: 8.75rem;
    margin-inline: 0;
  }

  .tab-chart__body {
    flex-direction: row;
    align-items: center;
    gap: 22px;
  }

  .tab-chart__legend-wrap {
    flex: 1;
  }
}

@keyframes tab-chart-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .tab-chart,
  .tab-chart__arc,
  .tab-chart__fill {
    animation: none;
    transition: none;
  }
}
</style>

<template>
  <div class="page-period">
    <div class="page-period__inner">
      <div v-if="title" class="page-period__heading">
        <h1 class="page-period__title">{{ title }}</h1>
        <p class="page-period__hint">{{ t('filter.todayHint') }}</p>
      </div>
      <PeriodFilterBar :show-hint="!title" />
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import PeriodFilterBar from '@/components/layout/PeriodFilterBar.vue'

defineProps({
  /** Desktop page title (mobile uses sticky PageToolbar title instead) */
  title: { type: String, default: '' },
})

const { t } = useI18n()
</script>

<style scoped>
/* In-flow in ion-content — scrolls away; never sticky / fixed */
.page-period {
  position: static;
  z-index: auto;
  padding: 10px 0 12px;
  margin: 0;
  background: transparent;
}

.page-period__inner {
  padding-inline: var(--layout-page-padding-x);
}

.page-period__heading {
  display: none;
}

.page-period :deep(.period-filter) {
  padding: 10px 12px;
  margin: 0;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.page-period :deep(.period-filter__segment) {
  margin-bottom: 8px;
}

.page-period :deep(.period-filter__hint) {
  margin-top: 6px;
}

@media (min-width: 1024px) {
  .page-period {
    padding: 28px 0 16px;
  }

  .page-period__heading {
    display: block;
    margin-bottom: 16px;
  }

  .page-period__title {
    margin: 0;
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-bold);
    letter-spacing: var(--letter-spacing-tight);
    color: var(--color-text);
    line-height: var(--line-height-tight);
  }

  .page-period__hint {
    margin: 6px 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-text-muted);
  }

  .page-period__inner {
    max-width: var(--layout-content-rail);
    margin-inline: auto;
  }

  .page-period :deep(.period-filter) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    padding: 12px 14px;
    border-radius: var(--radius-xl);
  }

  .page-period :deep(.period-filter__segment) {
    flex: 1 1 22rem;
    max-width: 32rem;
    margin-bottom: 0;
  }

  .page-period :deep(.period-filter__nav) {
    flex: 0 1 auto;
    margin-inline-start: 0;
    max-width: none;
    min-width: 16rem;
  }

  .page-period :deep(.period-filter__hint) {
    display: none;
  }
}
</style>

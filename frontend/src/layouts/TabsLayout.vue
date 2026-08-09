<template>
  <ion-page>
    <ion-tabs class="tabs-shell">
      <ion-router-outlet />
      <ion-tab-bar slot="bottom" class="tab-bar">
        <div class="tab-bar__rail">
          <div class="tab-bar__brand">
            <BrandMark size="sm" :show-wordmark="true" />
          </div>
          <ion-tab-button tab="home" href="/tabs/home">
            <ion-icon :icon="gridOutline" />
            <ion-label>{{ t('nav.home') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="income" href="/tabs/income">
            <ion-icon :icon="trendingUpOutline" />
            <ion-label>{{ t('nav.income') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="expenses" href="/tabs/expenses">
            <ion-icon :icon="trendingDownOutline" />
            <ion-label>{{ t('nav.expenses') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="loans" href="/tabs/loans">
            <ion-icon :icon="walletOutline" />
            <ion-label>{{ t('nav.loans') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button
            class="tab-bar__desktop-only"
            tab="analytics"
            href="/tabs/analytics"
          >
            <ion-icon :icon="pieChartOutline" />
            <ion-label>{{ t('nav.analytics') }}</ion-label>
          </ion-tab-button>
          <ion-tab-button
            class="tab-bar__desktop-only"
            tab="salary"
            href="/tabs/salary"
          >
            <ion-icon :icon="calculatorOutline" />
            <ion-label>{{ t('nav.salary') }}</ion-label>
          </ion-tab-button>
          <button
            type="button"
            class="tab-bar__more"
            :class="{ 'tab-bar__more--active': moreSelected }"
            :aria-expanded="moreOpen"
            :aria-haspopup="true"
            :aria-label="t('nav.more')"
            @click="moreOpen = true"
          >
            <ion-icon :icon="ellipsisHorizontalOutline" aria-hidden="true" />
            <span class="tab-bar__more-label">{{ t('nav.more') }}</span>
          </button>
          <div class="tab-bar__actions">
            <ToolbarActions variant="desktop" id-prefix="desktop-header" />
          </div>
        </div>
      </ion-tab-bar>
    </ion-tabs>

    <IonModal
      :is-open="moreOpen"
      class="tab-more-modal"
      :breakpoints="[0, 0.42, 0.7]"
      :initial-breakpoint="0.42"
      :expand-to-scroll="false"
      handle
      handle-behavior="cycle"
      @didDismiss="moreOpen = false"
    >
      <div class="tab-more-modal__sheet">
        <header class="tab-more-modal__header">
          <h2 class="tab-more-modal__title">{{ t('nav.more') }}</h2>
          <button
            type="button"
            class="tab-more-modal__done"
            @click="moreOpen = false"
          >
            {{ t('common.close') }}
          </button>
        </header>
        <nav class="tab-more-modal__nav" :aria-label="t('nav.more')">
          <a
            v-for="item in moreItems"
            :key="item.href"
            class="tab-more-modal__link"
            :class="{ 'tab-more-modal__link--active': route.path === item.href }"
            :href="item.href"
            @click.prevent="goMore(item.href)"
          >
            <span class="tab-more-modal__icon" aria-hidden="true">
              <ion-icon :icon="item.icon" />
            </span>
            <span class="tab-more-modal__copy">
              <span class="tab-more-modal__label">{{ t(item.labelKey) }}</span>
              <span class="tab-more-modal__hint">{{ t(item.hintKey) }}</span>
            </span>
          </a>
        </nav>
      </div>
    </IonModal>
  </ion-page>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import {
  IonPage,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
  IonModal,
} from '@ionic/vue'
import {
  gridOutline,
  pieChartOutline,
  trendingDownOutline,
  trendingUpOutline,
  walletOutline,
  calculatorOutline,
  ellipsisHorizontalOutline,
} from 'ionicons/icons'
import BrandMark from '@/components/ui/BrandMark.vue'
import ToolbarActions from '@/components/layout/ToolbarActions.vue'
import { provideCurrencyFilter } from '@/composables/useCurrencyFilter'
import { providePeriodFilter } from '@/composables/usePeriodFilter'
import { useFinanceTabFilterLifecycle } from '@/composables/useFinanceTabFilter'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

provideCurrencyFilter()
providePeriodFilter()
useFinanceTabFilterLifecycle()

const moreOpen = ref(false)
const isDesktop = ref(
  typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false,
)

const moreItems = [
  {
    href: '/tabs/analytics',
    icon: pieChartOutline,
    labelKey: 'nav.analytics',
    hintKey: 'nav.analyticsHint',
  },
  {
    href: '/tabs/salary',
    icon: calculatorOutline,
    labelKey: 'nav.salary',
    hintKey: 'nav.salaryHint',
  },
]

const moreSelected = computed(
  () =>
    !isDesktop.value &&
    (route.path.startsWith('/tabs/analytics') || route.path.startsWith('/tabs/salary')),
)

function goMore(href) {
  moreOpen.value = false
  router.push(href)
}

let mediaQuery = null

function syncDesktop(event) {
  isDesktop.value = event.matches
  if (event.matches) moreOpen.value = false
}

onMounted(() => {
  mediaQuery = window.matchMedia('(min-width: 1024px)')
  isDesktop.value = mediaQuery.matches
  mediaQuery.addEventListener('change', syncDesktop)
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', syncDesktop)
})

watch(
  () => route.path,
  () => {
    moreOpen.value = false
  },
)
</script>

<style scoped>
.tab-bar {
  --padding-start: 0;
  --padding-end: 0;
}

.tab-bar__brand,
.tab-bar__actions {
  display: none;
}

/* Mobile: rail is transparent so tab buttons stay direct flex children of the bar */
.tab-bar__rail {
  display: contents;
}

.tab-bar__desktop-only {
  display: none;
}

.tab-bar__more {
  appearance: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1 1 0;
  min-width: 0;
  height: calc(var(--layout-tab-dock-height) - 10px);
  min-height: calc(var(--layout-tab-dock-height) - 10px);
  margin: 5px 2px;
  padding-inline: 4px;
  border: none;
  border-radius: 16px;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  letter-spacing: var(--letter-spacing-tight);
  cursor: pointer;
  transition:
    color var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out);
}

.tab-bar__more--active {
  background: color-mix(in srgb, var(--color-primary-muted) 88%, transparent);
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
}

.tab-bar__more ion-icon {
  font-size: var(--font-size-lg);
  margin-bottom: 2px;
}

.tab-bar__more-label {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tab-more-modal__sheet {
  box-sizing: border-box;
  height: 100%;
  padding: 10px 18px calc(24px + env(safe-area-inset-bottom, 0px));
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-primary-muted) 35%, transparent),
      transparent 28%
    ),
    var(--color-bg-elevated);
  color: var(--color-text);
}

.tab-more-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.tab-more-modal__title {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
}

.tab-more-modal__done {
  appearance: none;
  flex-shrink: 0;
  border: none;
  background: var(--color-primary);
  color: var(--color-text-inverse);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  min-height: var(--layout-control-height);
  padding: 8px 16px;
  border-radius: var(--radius-full);
  cursor: pointer;
}

.tab-more-modal__nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tab-more-modal__link {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: var(--layout-touch-target);
  padding: 12px 14px;
  border-radius: 16px;
  border: 1px solid var(--color-border-subtle);
  background: color-mix(in srgb, var(--color-bg-muted) 50%, var(--color-bg-elevated));
  color: inherit;
  text-decoration: none;
}

.tab-more-modal__link--active {
  border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
  background: color-mix(in srgb, var(--color-primary-muted) 70%, var(--color-bg-elevated));
}

.tab-more-modal__icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 14px;
  font-size: 1.15rem;
  color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary-muted) 90%, transparent);
}

.tab-more-modal__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.tab-more-modal__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.tab-more-modal__hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

@media (min-width: 1024px) {
  .tab-bar__more {
    display: none;
  }

  .tab-bar__desktop-only {
    display: flex;
  }

  .tab-bar {
    --background: color-mix(in srgb, var(--color-bg-elevated) 94%, transparent);
    height: var(--layout-header-height);
  }

  /*
   * Desktop rail: same max-width + padding as .page-container / .layout-inline
   * so brand, nav, and language/theme line up with page content.
   */
  .tab-bar__rail {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    width: min(100%, var(--layout-shell-max));
    max-width: var(--layout-shell-max);
    flex: 0 1 var(--layout-shell-max);
    height: 100%;
    margin-inline: auto;
    padding-inline: var(--layout-page-padding-x);
    gap: 0;
    min-width: 0;
  }

  .tab-bar__brand {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    height: var(--layout-control-height);
    margin-inline-end: 16px;
    padding-inline-end: 16px;
    border-inline-end: 1px solid var(--color-border);
  }

  .tab-bar__actions {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    height: auto;
    min-height: var(--layout-control-height);
    margin-inline-start: auto;
    padding-inline-start: 16px;
    border-inline-start: 1px solid var(--color-border);
    min-width: 0;
    overflow: visible;
    z-index: 2;
  }

  .tabs-shell :deep(ion-tab-button) {
    --color: var(--color-text-secondary);
    --color-selected: var(--color-primary);
    flex: 0 0 auto;
    flex-direction: row;
    justify-content: center;
    align-items: center;
  }

  .tabs-shell :deep(ion-tab-button.tab-selected) {
    color: var(--color-primary);
    font-weight: var(--font-weight-semibold);
  }

  .tabs-shell :deep(ion-tab-button ion-icon) {
    font-size: var(--font-size-base);
    margin-bottom: 0;
    margin-inline-end: 8px;
  }

  .tabs-shell :deep(ion-tab-button ion-label) {
    font-size: var(--font-size-sm);
    letter-spacing: var(--letter-spacing-tight);
  }
}
</style>

<style>
ion-modal.tab-more-modal {
  --background: var(--color-bg-elevated);
  --backdrop-opacity: 0.48;
}

ion-modal.tab-more-modal::part(content) {
  border-radius: 24px 24px 0 0;
  box-shadow: 0 -12px 40px color-mix(in srgb, var(--color-primary) 14%, transparent);
}
</style>

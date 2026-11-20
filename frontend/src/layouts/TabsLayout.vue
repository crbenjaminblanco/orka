<template>
  <ion-page>
    <ion-tabs class="tabs-shell">
      <ion-router-outlet />
      <ion-tab-bar slot="bottom" class="tab-bar">
        <!-- Direct children only — nested wrappers break Ionic/WebKit tab layout -->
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
          class="tab-bar__chat"
          :class="{ 'tab-bar__chat--open': chatOpen }"
          :aria-label="t('nav.assistant')"
          :aria-pressed="chatOpen"
          @click="openChat()"
        >
          <ion-icon :icon="sparklesOutline" aria-hidden="true" />
          <span class="tab-bar__chat-label">{{ t('nav.assistant') }}</span>
        </button>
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
      </ion-tab-bar>
    </ion-tabs>

    <button
      v-show="!chatOpen"
      type="button"
      class="tab-chat-fab"
      :aria-label="t('nav.assistant')"
      @click="openChat()"
    >
      <ion-icon :icon="sparklesOutline" aria-hidden="true" />
    </button>

    <IonModal
      :is-open="moreOpen"
      class="tab-more-modal"
      :breakpoints="isDesktop ? undefined : [0, 0.48, 0.75]"
      :initial-breakpoint="isDesktop ? undefined : 0.48"
      :expand-to-scroll="false"
      :handle="!isDesktop"
      handle-behavior="cycle"
      @didDismiss="moreOpen = false"
    >
      <div class="sheet-modal" :class="{ 'sheet-modal--card': isDesktop }">
        <header class="sheet-modal__header">
          <h2 class="sheet-modal__title">{{ t('nav.more') }}</h2>
          <button
            type="button"
            class="sheet-modal__done"
            @click="moreOpen = false"
          >
            {{ t('common.close') }}
          </button>
        </header>
        <nav class="sheet-modal__nav" :aria-label="t('nav.more')">
          <button
            type="button"
            class="sheet-modal__row"
            @click="openChatFromMore"
          >
            <span class="sheet-modal__row-icon" aria-hidden="true">
              <ion-icon :icon="sparklesOutline" />
            </span>
            <span class="sheet-modal__row-copy">
              <span class="sheet-modal__row-label">{{ t('nav.assistant') }}</span>
              <span class="sheet-modal__row-hint">{{ t('nav.assistantHint') }}</span>
            </span>
          </button>
          <a
            v-for="item in visibleMoreNavItems"
            :key="item.href"
            class="sheet-modal__row"
            :class="{ 'sheet-modal__row--active': route.path === item.href }"
            :href="item.href"
            @click.prevent="goMore(item.href)"
          >
            <span class="sheet-modal__row-icon" aria-hidden="true">
              <ion-icon :icon="item.icon" />
            </span>
            <span class="sheet-modal__row-copy">
              <span class="sheet-modal__row-label">{{ t(item.labelKey) }}</span>
              <span class="sheet-modal__row-hint">{{ t(item.hintKey) }}</span>
            </span>
          </a>
          <button
            type="button"
            class="sheet-modal__row"
            @click="openSettings"
          >
            <span class="sheet-modal__row-icon" aria-hidden="true">
              <ion-icon :icon="settingsOutline" />
            </span>
            <span class="sheet-modal__row-copy">
              <span class="sheet-modal__row-label">{{ t('settings.title') }}</span>
              <span class="sheet-modal__row-hint">{{ t('settings.openHint') }}</span>
            </span>
          </button>
        </nav>
      </div>
    </IonModal>

    <AppSettingsModal
      v-model:is-open="settingsOpen"
      :sheet="!isDesktop"
    />

    <IonModal
      :is-open="chatOpen"
      class="assistant-chat-modal"
      :class="{ 'assistant-chat-modal--widget': isDesktop }"
      :breakpoints="isDesktop ? undefined : [0, 0.94, 1]"
      :initial-breakpoint="isDesktop ? undefined : 0.94"
      :expand-to-scroll="false"
      :handle="!isDesktop"
      handle-behavior="cycle"
      @didDismiss="closeChat"
    >
      <AssistantPage v-if="chatOpen" @close="closeChat" />
    </IonModal>
  </ion-page>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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
  sparklesOutline,
  settingsOutline,
} from 'ionicons/icons'
import BrandMark from '@/components/ui/BrandMark.vue'
import AppSettingsModal from '@/components/layout/AppSettingsModal.vue'
import AssistantPage from '@/features/assistant/AssistantPage.vue'
import { provideCurrencyFilter } from '@/composables/useCurrencyFilter'
import { providePeriodFilter } from '@/composables/usePeriodFilter'
import { provideAssistantOverlay } from '@/composables/useAssistantOverlay'
import { useFinanceTabFilterLifecycle } from '@/composables/useFinanceTabFilter'
import { DESKTOP_SHELL_MQ } from '@/constants/breakpoints'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

provideCurrencyFilter()
providePeriodFilter()
useFinanceTabFilterLifecycle()
const { isOpen: chatOpen, openChat, closeChat } = provideAssistantOverlay()

const moreOpen = ref(false)
const settingsOpen = ref(false)
const isDesktop = ref(
  typeof window !== 'undefined' ? window.matchMedia(DESKTOP_SHELL_MQ).matches : false,
)

const moreNavItems = [
  {
    href: '/tabs/analytics',
    icon: pieChartOutline,
    labelKey: 'nav.analytics',
    hintKey: 'nav.analyticsHint',
    mobileOnly: true,
  },
  {
    href: '/tabs/salary',
    icon: calculatorOutline,
    labelKey: 'nav.salary',
    hintKey: 'nav.salaryHint',
    mobileOnly: true,
  },
]

const visibleMoreNavItems = computed(() =>
  moreNavItems.filter((item) => !item.mobileOnly || !isDesktop.value),
)

const moreSelected = computed(
  () =>
    !isDesktop.value &&
    (route.path.startsWith('/tabs/analytics') || route.path.startsWith('/tabs/salary')),
)

function goMore(href) {
  moreOpen.value = false
  router.push(href)
}

function openChatFromMore() {
  moreOpen.value = false
  nextTick(() => {
    openChat()
  })
}

function consumeChatQuery() {
  const chatFlag = route.query.chat
  const prompt = String(route.query.q || '').trim()
  if (chatFlag !== '1' && chatFlag !== 'true') return

  const nextQuery = { ...route.query }
  delete nextQuery.chat
  delete nextQuery.q
  router.replace({ path: route.path, query: nextQuery })
  openChat(prompt)
}

function openSettings() {
  moreOpen.value = false
  nextTick(() => {
    settingsOpen.value = true
  })
}

let mediaQuery = null

function syncDesktop(event) {
  isDesktop.value = event.matches
  if (event.matches) moreOpen.value = false
}

onMounted(() => {
  mediaQuery = window.matchMedia(DESKTOP_SHELL_MQ)
  isDesktop.value = mediaQuery.matches
  mediaQuery.addEventListener('change', syncDesktop)

  // Warm tab chunks while idle so tab switches feel instant
  const warm = () => {
    import('@/features/home/HomePage.vue')
    import('@/features/income/IncomePage.vue')
    import('@/features/expenses/ExpensesPage.vue')
    import('@/features/loans/LoansPage.vue')
    import('@/features/analytics/AnalyticsPage.vue')
    import('@/features/salary/SalaryCalculatorPage.vue')
  }
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(warm, { timeout: 1800 })
  } else {
    setTimeout(warm, 400)
  }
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

watch(
  () => [route.query.chat, route.query.q],
  () => {
    consumeChatQuery()
  },
  { immediate: true },
)
</script>

<style scoped>
.tab-bar {
  --padding-start: 0;
  --padding-end: 0;
}

.tab-bar__brand {
  display: none;
}

.tab-bar__desktop-only {
  display: none !important;
}

.tab-bar__more {
  appearance: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1 1 0;
  min-width: 0;
  height: var(--layout-tab-dock-height);
  min-height: var(--layout-tab-dock-height);
  margin: 0;
  padding-inline: 2px;
  border: none;
  border-radius: var(--layout-tab-pill-radius);
  background: transparent;
  color: var(--color-text-secondary);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  letter-spacing: var(--letter-spacing-tight);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    color var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out);
}

.tab-bar__more--active {
  background: transparent;
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
}

.tab-bar__more ion-icon {
  font-size: 1.25rem;
  margin-bottom: 1px;
}

.tab-bar__more-label {
  display: block;
  font-size: var(--font-size-xs);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.1;
}

.tab-bar__chat {
  display: none;
}

.tab-chat-fab {
  appearance: none;
  position: fixed;
  right: max(1rem, env(safe-area-inset-right, 0px));
  bottom: calc(var(--layout-tab-dock-clearance) + 0.35rem);
  z-index: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.4rem;
  height: 3.4rem;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(
    155deg,
    var(--color-primary),
    color-mix(in srgb, var(--color-primary) 78%, var(--color-accent))
  );
  color: var(--color-text-inverse);
  box-shadow:
    0 12px 28px color-mix(in srgb, var(--color-primary) 28%, transparent),
    var(--shadow-md);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.tab-chat-fab ion-icon {
  font-size: 1.45rem;
}

@media (min-width: 480px) {
  .tab-bar__more ion-icon {
    font-size: var(--font-size-lg);
    margin-bottom: 2px;
  }
}

/* Desktop web shell (≥1024): top nav. Below this = app shell (bottom dock). */
@media (min-width: 1024px) {
  .tab-bar__desktop-only {
    display: flex !important;
  }

  .tab-bar {
    --background: var(--color-bg-elevated);
    height: var(--layout-header-height);
    min-height: var(--layout-header-height);
    max-height: var(--layout-header-height);
    box-sizing: border-box;
    justify-content: center;
    align-items: center;
    gap: var(--space-1);
    width: 100%;
    max-width: 100%;
    min-width: 0;
    overflow: visible;
    padding-inline: max(
      var(--layout-page-padding-x),
      calc((100% - var(--layout-shell-max)) / 2 + var(--layout-page-padding-x))
    );
  }

  .tab-bar__brand {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    height: var(--layout-control-height);
    margin-inline-end: var(--space-5);
    padding-inline-end: var(--space-5);
    border-inline-end: none;
    box-shadow: 1px 0 0 var(--color-border-subtle);
  }

  .tab-bar__brand :deep(.brand-mark) {
    gap: var(--space-3);
  }

  .tab-bar__brand :deep(.brand-mark__icon) {
    width: 32px;
    height: 32px;
  }

  .tab-bar__brand :deep(.brand-mark__word) {
    display: inline;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    letter-spacing: -0.04em;
    color: var(--color-primary);
  }

  .tab-bar__chat {
    appearance: none;
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    height: calc(var(--layout-control-height) - 4px);
    min-height: calc(var(--layout-control-height) - 4px);
    margin-inline-start: auto;
    margin-inline-end: var(--space-2);
    padding-inline: var(--space-3);
    border: 0;
    border-radius: var(--radius-full);
    background: linear-gradient(
      155deg,
      var(--color-primary),
      color-mix(in srgb, var(--color-primary) 78%, var(--color-accent))
    );
    color: var(--color-text-inverse);
    font: inherit;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    box-shadow: var(--shadow-sm);
    cursor: pointer;
  }

  .tab-bar__chat ion-icon {
    font-size: var(--font-size-base);
  }

  .tab-bar__chat--open {
    box-shadow: var(--shadow-md);
  }

  .tab-chat-fab {
    display: none;
  }

  .tab-bar__more {
    display: flex;
    flex: 0 0 auto;
    flex-direction: row;
    justify-content: center;
    align-items: center;
    height: calc(var(--layout-control-height) - 4px);
    min-height: calc(var(--layout-control-height) - 4px);
    margin-inline-start: 0;
    padding-inline: var(--space-3);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-full);
    background: color-mix(in srgb, var(--color-bg-muted) 70%, var(--color-bg-elevated));
    box-shadow: var(--shadow-sm);
    color: var(--color-text);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
  }

  .tab-bar__more ion-icon {
    font-size: var(--font-size-base);
    margin-bottom: 0;
    margin-inline-end: var(--space-2);
  }

  .tab-bar__more-label {
    font-size: var(--font-size-sm);
  }

  .tab-bar__more--active,
  .tab-bar__more:hover {
    border-color: color-mix(in srgb, var(--color-primary) 22%, var(--color-border));
    background: var(--color-bg-elevated);
    color: var(--color-primary);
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
    margin-inline-end: var(--space-2);
    opacity: 0.88;
  }

  .tabs-shell :deep(ion-tab-button.tab-selected ion-icon) {
    opacity: 1;
  }

  .tabs-shell :deep(ion-tab-button ion-label) {
    display: block;
    font-size: var(--font-size-sm);
    font-weight: inherit;
    letter-spacing: var(--letter-spacing-tight);
  }
}
</style>

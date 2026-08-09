<template>
  <footer
    class="app-mobile-footer"
    :class="{ 'app-mobile-footer--settings-only': !showAbout }"
  >
    <div class="app-mobile-footer__inner layout-inline">
      <section v-if="showAbout" class="app-mobile-footer__about">
        <div class="app-mobile-footer__about-row">
          <BrandMark size="sm" :show-wordmark="false" class="app-mobile-footer__brand" />
          <div class="app-mobile-footer__copy">
            <h3 class="app-mobile-footer__about-title">{{ t('home.aboutTitle') }}</h3>
            <p class="app-mobile-footer__about-text">{{ t('home.aboutText') }}</p>
          </div>
        </div>
      </section>

      <button
        type="button"
        class="app-mobile-footer__settings-btn"
        :aria-expanded="settingsOpen"
        :aria-haspopup="true"
        @click="settingsOpen = true"
      >
        <span class="app-mobile-footer__settings-lead">
          <span class="app-mobile-footer__settings-icon" aria-hidden="true">
            <ion-icon :icon="settingsOutline" />
          </span>
          <span class="app-mobile-footer__settings-copy">
            <span class="app-mobile-footer__settings-label">{{ t('settings.title') }}</span>
            <span class="app-mobile-footer__settings-hint">{{ t('settings.openHint') }}</span>
          </span>
        </span>
        <ion-icon
          class="app-mobile-footer__settings-chevron"
          :icon="chevronForwardOutline"
          aria-hidden="true"
        />
      </button>
    </div>

    <IonModal
      :is-open="settingsOpen"
      class="app-settings-modal"
      :breakpoints="[0, 0.62, 0.9]"
      :initial-breakpoint="0.62"
      :expand-to-scroll="false"
      handle
      handle-behavior="cycle"
      @didDismiss="settingsOpen = false"
    >
      <div class="app-settings-modal__sheet">
        <header class="app-settings-modal__header">
          <div class="app-settings-modal__titles">
            <h2 class="app-settings-modal__title">{{ t('settings.title') }}</h2>
            <p class="app-settings-modal__subtitle">{{ t('settings.subtitle') }}</p>
          </div>
          <button
            type="button"
            class="app-settings-modal__done"
            @click="settingsOpen = false"
          >
            {{ t('settings.done') }}
          </button>
        </header>

        <div class="app-settings-modal__body">
          <AppAppearanceBar />
        </div>
      </div>
    </IonModal>
  </footer>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonModal, IonIcon } from '@ionic/vue'
import { chevronForwardOutline, settingsOutline } from 'ionicons/icons'
import BrandMark from '@/components/ui/BrandMark.vue'
import AppAppearanceBar from '@/components/layout/AppAppearanceBar.vue'

defineProps({
  showAbout: { type: Boolean, default: false },
})

const { t } = useI18n()
const settingsOpen = ref(false)

let mediaQuery = null

function syncDesktop(event) {
  if (event.matches) settingsOpen.value = false
}

onMounted(() => {
  mediaQuery = window.matchMedia('(min-width: 1024px)')
  mediaQuery.addEventListener('change', syncDesktop)
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', syncDesktop)
})
</script>

<style scoped>
.app-mobile-footer {
  margin-top: 28px;
  border-top: none;
  background: transparent;
  padding: 4px 0 var(--layout-tab-dock-clearance);
}

.app-mobile-footer__inner {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-block: 0;
}

.app-mobile-footer__about-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
}

.app-mobile-footer__brand {
  flex-shrink: 0;
}

.app-mobile-footer__copy {
  min-width: 0;
  max-width: 36rem;
}

.app-mobile-footer__about-title {
  margin: 0 0 6px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.app-mobile-footer__about-text {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-normal);
}

.app-mobile-footer__settings-btn {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  min-height: var(--layout-touch-target);
  padding: 12px 12px 12px 14px;
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  border-radius: 18px;
  background: color-mix(in srgb, var(--color-bg-elevated) 94%, transparent);
  box-shadow:
    0 8px 24px color-mix(in srgb, var(--color-primary) 6%, transparent),
    var(--shadow-sm);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.app-mobile-footer__settings-btn:active {
  transform: scale(0.985);
}

.app-mobile-footer__settings-btn:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

.app-mobile-footer__settings-lead {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.app-mobile-footer__settings-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 14px;
  font-size: 1.15rem;
  color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary-muted) 90%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-primary) 18%, transparent);
}

.app-mobile-footer__settings-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.app-mobile-footer__settings-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.app-mobile-footer__settings-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.app-mobile-footer__settings-chevron {
  flex-shrink: 0;
  font-size: var(--font-size-base);
  color: var(--color-text-muted);
  opacity: 0.55;
}

.app-settings-modal__sheet {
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
  overflow: auto;
}

.app-settings-modal__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.app-settings-modal__title {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
}

.app-settings-modal__subtitle {
  margin: 4px 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.app-settings-modal__done {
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
  box-shadow: var(--shadow-sm);
}

.app-settings-modal__body {
  padding: 14px;
  border: 1px solid var(--color-border-subtle);
  border-radius: 18px;
  background: color-mix(in srgb, var(--color-bg-muted) 55%, var(--color-bg-elevated));
}

@media (min-width: 640px) {
  .app-mobile-footer__about-row {
    flex-direction: row;
    align-items: center;
    gap: 20px;
  }

  .app-mobile-footer__copy {
    flex: 1 1 auto;
    padding-inline-start: 20px;
    border-inline-start: 1px solid var(--color-border);
  }
}

/* Desktop: language/theme live in the top nav */
@media (min-width: 1024px) {
  .app-mobile-footer__settings-btn {
    display: none;
  }

  .app-mobile-footer--settings-only {
    display: none;
  }

  .app-mobile-footer {
    margin-top: 48px;
    padding: 36px 0 48px;
  }
}
</style>

<style>
ion-modal.app-settings-modal {
  --background: var(--color-bg-elevated);
  --backdrop-opacity: 0.48;
}

ion-modal.app-settings-modal::part(content) {
  border-radius: 24px 24px 0 0;
  box-shadow: 0 -12px 40px color-mix(in srgb, var(--color-primary) 14%, transparent);
}
</style>

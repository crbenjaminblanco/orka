<template>
  <footer v-if="showAbout" class="app-mobile-footer">
    <div class="app-mobile-footer__inner layout-inline">
      <section class="app-mobile-footer__about">
        <div class="app-mobile-footer__about-row">
          <BrandMark size="sm" :show-wordmark="false" class="app-mobile-footer__brand" />
          <div class="app-mobile-footer__copy">
            <h3 class="app-mobile-footer__about-title">{{ t('home.aboutTitle') }}</h3>
            <p class="app-mobile-footer__about-text">{{ t('home.aboutText') }}</p>
          </div>
        </div>
      </section>
    </div>
  </footer>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import BrandMark from '@/components/ui/BrandMark.vue'

defineProps({
  showAbout: { type: Boolean, default: false },
})

const { t } = useI18n()
</script>

<style scoped>
.app-mobile-footer {
  margin-top: var(--layout-section-gap);
  border-top: none;
  background: transparent;
  padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
}

.app-mobile-footer__inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-block: var(--space-4);
}

.app-mobile-footer__about-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.app-mobile-footer__brand {
  flex-shrink: 0;
  margin-top: 2px;
}

.app-mobile-footer__copy {
  min-width: 0;
}

.app-mobile-footer__about-title {
  margin: 0 0 var(--space-1);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.app-mobile-footer__about-text {
  margin: 0;
  font-size: var(--font-size-meta);
  line-height: var(--line-height-normal);
  color: var(--color-text-muted);
}

@media (min-width: 1024px) {
  .app-mobile-footer {
    display: none;
  }
}
</style>

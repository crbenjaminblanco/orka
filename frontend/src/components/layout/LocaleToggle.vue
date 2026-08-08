<template>
  <ion-button
    id="locale-toggle-trigger"
    fill="clear"
    class="locale-toggle"
    :aria-label="t('settings.language')"
  >
    <span slot="icon-only" class="locale-toggle__code">{{ currentCode }}</span>
  </ion-button>

  <ion-popover trigger="locale-toggle-trigger" dismiss-on-select="true">
    <ion-list lines="none" class="locale-toggle__list">
      <ion-item
        v-for="opt in options"
        :key="opt.value"
        button
        :detail="false"
        @click="selectLocale(opt.value)"
      >
        <ion-label>{{ opt.label }}</ion-label>
        <ion-icon
          v-if="locale === opt.value"
          slot="end"
          :icon="checkmarkOutline"
          color="primary"
          aria-hidden="true"
        />
      </ion-item>
    </ion-list>
  </ion-popover>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  IonButton,
  IonIcon,
  IonPopover,
  IonList,
  IonItem,
  IonLabel,
} from '@ionic/vue'
import { checkmarkOutline } from 'ionicons/icons'
import { useLocale } from '@/composables/useLocale'

const { t } = useI18n()
const { locale, options } = useLocale()

const currentCode = computed(() => locale.value.toUpperCase())

function selectLocale(value) {
  locale.value = value
}
</script>

<style scoped>
.locale-toggle {
  --color: var(--color-text-muted);
}

.locale-toggle__code {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.5rem;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
}

.locale-toggle__list {
  padding: 4px 0;
  min-width: 160px;
}
</style>

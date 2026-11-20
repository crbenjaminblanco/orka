<template>
  <div class="app-appearance" :aria-label="t('settings.appearance')">
    <div class="app-appearance__group">
      <span class="app-appearance__label">{{ t('settings.theme') }}</span>
      <div class="app-appearance__chips" role="tablist" :aria-label="t('settings.theme')">
        <button
          v-for="opt in themeOptions"
          :key="opt.value"
          type="button"
          role="tab"
          class="app-appearance__chip"
          :class="{ 'app-appearance__chip--active': theme === opt.value }"
          :aria-selected="theme === opt.value"
          @click="selectTheme(opt.value)"
        >
          <ion-icon class="app-appearance__chip-icon" :icon="opt.icon" aria-hidden="true" />
          {{ t(opt.labelKey) }}
        </button>
      </div>
    </div>

    <div class="app-appearance__group">
      <span class="app-appearance__label">{{ t('settings.language') }}</span>
      <div class="app-appearance__chips" role="tablist" :aria-label="t('settings.language')">
        <button
          v-for="opt in localeOptions"
          :key="opt.value"
          type="button"
          role="tab"
          class="app-appearance__chip"
          :class="{ 'app-appearance__chip--active': locale === opt.value }"
          :aria-selected="locale === opt.value"
          @click="selectLocale(opt.value)"
        >
          <FlagIcon :code="opt.value" size="sm" class="app-appearance__flag" />
          {{ opt.code }}
        </button>
      </div>
    </div>

    <div class="app-appearance__group">
      <span class="app-appearance__label">{{ t('settings.amountFormat') }}</span>
      <div class="app-appearance__chips" role="tablist" :aria-label="t('settings.amountFormat')">
        <button
          v-for="opt in amountFormatOptions"
          :key="opt.value"
          type="button"
          role="tab"
          class="app-appearance__chip"
          :class="{ 'app-appearance__chip--active': amountFormat === opt.value }"
          :aria-selected="amountFormat === opt.value"
          @click="selectAmountFormat(opt.value)"
        >
          {{ t(opt.labelKey) }}
        </button>
      </div>
      <p class="app-appearance__hint">{{ t('settings.amountFormatHint') }}</p>
    </div>

    <CurrencyFilterBar class="app-appearance__currency" />

    <button
      v-if="showLogout"
      type="button"
      class="app-appearance__logout"
      @click="onLogout"
    >
      {{ t('auth.signOut') }}
    </button>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { IonIcon } from '@ionic/vue'
import { moonOutline, sunnyOutline } from 'ionicons/icons'
import FlagIcon from '@/components/ui/FlagIcon.vue'
import CurrencyFilterBar from '@/components/layout/CurrencyFilterBar.vue'
import { useAuth } from '@/composables/useAuth'
import { useAmountFormat } from '@/composables/useAmountFormat'
import { useLocale } from '@/composables/useLocale'
import { useTheme } from '@/composables/useTheme'
import { isAuthConfigured } from '@/config/amplify'

const { t } = useI18n()
const router = useRouter()
const { setTheme, getTheme } = useTheme()
const { locale, options } = useLocale()
const { mode: amountFormat, setMode: setAmountFormatMode } = useAmountFormat()
const { logout } = useAuth()

const theme = ref('light')
const showLogout = computed(() => isAuthConfigured())

const themeOptions = [
  { value: 'light', labelKey: 'settings.themeLight', icon: sunnyOutline },
  { value: 'dark', labelKey: 'settings.themeDark', icon: moonOutline },
]

const amountFormatOptions = [
  { value: 'compact', labelKey: 'settings.amountFormatCompact' },
  { value: 'full', labelKey: 'settings.amountFormatFull' },
]

const localeOptions = computed(() =>
  options.map((opt) => ({
    value: opt.value,
    code: String(opt.value).toUpperCase(),
  })),
)

onMounted(() => {
  theme.value = getTheme()
})

function selectTheme(value) {
  theme.value = value
  setTheme(value)
}

function selectLocale(value) {
  locale.value = value
}

function selectAmountFormat(value) {
  setAmountFormatMode(value)
}

async function onLogout() {
  await logout()
  router.replace('/login')
}
</script>

<style scoped>
.app-appearance {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.app-appearance__group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.app-appearance__hint {
  flex: 1 1 100%;
  margin: 0;
  padding-inline-start: calc(4.5rem + 12px);
  font-size: var(--font-size-meta);
  color: var(--color-text-muted);
  line-height: var(--line-height-normal);
}

.app-appearance__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  min-width: 4.5rem;
}

.app-appearance__chips {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: var(--radius-full);
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-primary-muted) 32%, var(--color-bg-muted)) 0%,
      var(--color-bg-muted) 100%
    );
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 35%, transparent);
}

.app-appearance__chip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  padding: 6px 12px;
  border-radius: var(--radius-full);
  cursor: pointer;
  min-height: 40px;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.app-appearance__chip-icon {
  font-size: 1rem;
  color: inherit;
}

.app-appearance__flag {
  flex-shrink: 0;
}

.app-appearance__chip--active {
  background: var(--color-bg-elevated);
  color: var(--color-primary);
  box-shadow:
    0 4px 12px color-mix(in srgb, var(--color-primary) 10%, transparent),
    var(--shadow-sm);
}

.app-appearance__currency {
  min-width: 4.5rem;
}

.app-appearance__currency :deep(.currency-filter__label) {
  min-width: 4.5rem;
}

.app-appearance__logout {
  appearance: none;
  align-self: flex-start;
  margin-top: 2px;
  border: 1px solid color-mix(in srgb, var(--color-expense) 22%, var(--color-border));
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--color-expense-muted) 35%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 70%
    );
  color: var(--color-text-secondary);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  padding: 8px 12px;
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.app-appearance__logout:active {
  transform: scale(0.97);
}

.app-appearance__logout:hover {
  color: var(--color-expense);
  border-color: color-mix(in srgb, var(--color-expense) 35%, var(--color-border));
}
</style>

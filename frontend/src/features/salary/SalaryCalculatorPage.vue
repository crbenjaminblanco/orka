<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <header class="page-content-heading page-container">
        <h1 class="page-content-heading__title">{{ t('nav.salary') }}</h1>
        <p class="page-content-heading__subtitle">{{ t('salary.subtitle') }}</p>
      </header>
      <div class="salary-page page-container">
        <header class="salary-page__hero">
          <p class="salary-page__greeting">{{ t('salary.title') }}</p>
          <p class="salary-page__tagline">{{ t('salary.subtitle') }}</p>
        </header>

        <section class="salary-page__section">
          <h2 class="salary-page__section-title">{{ t('salary.inputs') }}</h2>
          <article class="salary-card">
            <SalaryField
              v-for="field in amountFields"
              :key="field.key"
              :label="t(field.labelKey)"
              :model-value="inputs[field.key]"
              :step="field.step"
              :min="field.min"
              @update:model-value="setInput(field.key, $event)"
            />
            <SalaryField
              v-for="field in payDayFields"
              :key="field.key"
              :label="t(field.labelKey)"
              :model-value="inputs[field.key]"
              :step="1"
              :min="field.min"
              :max="field.max"
              @update:model-value="setInput(field.key, $event)"
            />
            <SalaryField
              v-for="field in rateFields"
              :key="field.key"
              :label="t(field.labelKey)"
              :model-value="inputs[field.key]"
              :step="field.step"
              :min="field.min"
              :max="field.max"
              @update:model-value="setInput(field.key, $event)"
            />
            <ion-button fill="clear" size="small" class="salary-page__reset" @click="resetInputs">
              {{ t('salary.reset') }}
            </ion-button>
            <ion-button
              expand="block"
              class="salary-page__save"
              :disabled="saving"
              @click="updateSalary"
            >
              {{ saving ? t('common.loading') : t('salary.updateSalary') }}
            </ion-button>
            <p v-if="saveSuccess" class="salary-page__feedback salary-page__feedback--success">
              {{ t('salary.updateSuccess') }}
            </p>
            <p v-else-if="saveErrorKey" class="salary-page__feedback salary-page__feedback--error">
              {{ t(saveErrorKey) }}
            </p>
          </article>
        </section>

        <section class="salary-page__section">
          <h2 class="salary-page__section-title">{{ t('salary.results') }}</h2>
          <article class="salary-card salary-card--results">
            <SalaryResultRow
              :label="t('salary.monthlyBase')"
              :value="result.monthlyBase"
              muted
            />
            <SalaryResultRow
              :label="t('salary.grossTotal')"
              :value="result.grossTotal"
              highlight
            />

            <div class="salary-card__divider" />

            <SalaryResultRow :label="t('salary.caja')" :value="result.caja" deduction />
            <SalaryResultRow
              v-for="bracket in rentRows"
              :key="bracket.key"
              :label="bracket.label"
              :value="bracket.value"
              deduction
            />
            <SalaryResultRow
              :label="t('salary.totalDeductions')"
              :value="result.totalDeductions"
              deduction
              strong
            />
            <SalaryResultRow
              :label="t('salary.taxCredit')"
              :value="result.taxCredit"
              credit
            />

            <div class="salary-card__divider" />

            <SalaryResultRow
              :label="t('salary.netMonthly')"
              :value="result.netMonthly"
              highlight
              strong
            />
            <SalaryResultRow
              :label="t('salary.firstFortnight')"
              :value="result.firstFortnight"
            />
            <SalaryResultRow
              :label="t('salary.secondFortnight')"
              :value="result.secondFortnight"
              strong
            />

            <div class="salary-card__divider" />

            <SalaryResultRow
              :label="t('salary.aguinaldo')"
              :value="result.aguinaldo"
              highlight
              strong
            />
            <p class="salary-page__aguinaldo-hint">{{ t('salary.aguinaldoHint') }}</p>
            <p class="salary-page__aguinaldo-meta">{{ t('salary.aguinaldoLoadDate') }}</p>
            <p
              v-if="aguinaldoDocsOffline"
              class="salary-page__aguinaldo-meta salary-page__aguinaldo-meta--warn"
            >
              {{ t('salary.aguinaldoDocsOffline') }}
            </p>
            <a
              v-if="aguinaldoDocsUrl"
              class="salary-page__aguinaldo-link"
              :href="aguinaldoDocsUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ t('salary.aguinaldoDocs') }}
            </a>
          </article>
        </section>
      </div>
      <AppMobileFooter />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonPage, IonContent, IonButton } from '@ionic/vue'
import AppMobileFooter from '@/components/layout/AppMobileFooter.vue'
import SalaryField from '@/components/salary/SalaryField.vue'
import SalaryResultRow from '@/components/salary/SalaryResultRow.vue'
import { useSalaryCalculator } from '@/composables/useSalaryCalculator'

const { t } = useI18n()
const { inputs, result, setInput, resetInputs, updateSalary, saving, saveErrorKey, saveSuccess } =
  useSalaryCalculator()

const amountFields = [
  { key: 'annualBaseSalary', labelKey: 'salary.annualBase', step: 1, min: 0 },
  { key: 'extraAmount', labelKey: 'salary.extraAmount', step: 0.01, min: 0 },
  { key: 'overtime', labelKey: 'salary.overtime', step: 0.01, min: 0 },
  { key: 'bonus', labelKey: 'salary.bonus', step: 0.01, min: 0 },
]

const payDayFields = [
  { key: 'firstFortnightPayDay', labelKey: 'salary.firstFortnightPayDay', min: 1, max: 31 },
  { key: 'secondFortnightPayDay', labelKey: 'salary.secondFortnightPayDay', min: 1, max: 31 },
]

const rateFields = [
  { key: 'cajaRate', labelKey: 'salary.cajaRate', step: 0.0001, min: 0, max: 1 },
  { key: 'firstFortnightRate', labelKey: 'salary.firstFortnightRate', step: 0.01, min: 0, max: 1 },
  { key: 'taxCredit', labelKey: 'salary.taxCredit', step: 1, min: 0 },
  { key: 'aguinaldoMonthsWorked', labelKey: 'salary.aguinaldoMonths', step: 1, min: 0, max: 12 },
]

const rentRows = computed(() => [
  { key: 'rent1', label: t('salary.rent1'), value: result.value.rent1 },
  { key: 'rent2', label: t('salary.rent2'), value: result.value.rent2 },
  { key: 'rent3', label: t('salary.rent3'), value: result.value.rent3 },
  { key: 'rent4', label: t('salary.rent4'), value: result.value.rent4 },
])

const aguinaldoDocsUrl = computed(
  () => result.value.aguinaldoDetail?.docs?.pageUrl || null,
)

const aguinaldoDocsOffline = computed(() => {
  const docs = result.value.aguinaldoDetail?.docs
  if (!docs) return false
  return docs.reachable === false
})
</script>

<style scoped>
.salary-page {
  box-sizing: border-box;
}

@media (min-width: 1024px) {
  .salary-page {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--layout-section-gap);
    align-items: start;
  }

  .salary-page__hero {
    display: none;
  }
}

@media (min-width: 1440px) {
  .salary-page {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  }
}

.salary-page__hero {
  padding: 20px 0 16px;
}

.salary-page__greeting {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  margin: 0;
  background: linear-gradient(
    120deg,
    var(--color-text) 0%,
    color-mix(in srgb, var(--color-primary) 55%, var(--color-text)) 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.salary-page__tagline {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 6px 0 0;
}

.salary-page__section {
  margin-bottom: 24px;
}

.salary-page__section-title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin: 0 0 12px;
}

.salary-card {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background:
    radial-gradient(
      ellipse 90% 70% at 100% 0%,
      color-mix(in srgb, var(--color-primary) 10%, transparent),
      transparent 55%
    ),
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-primary-muted) 40%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 52%
    );
  border: 1px solid color-mix(in srgb, var(--color-primary) 12%, var(--color-border));
  border-radius: var(--layout-card-radius);
  box-shadow:
    0 10px 24px color-mix(in srgb, var(--color-primary) 8%, transparent),
    var(--shadow-sm);
  padding: 16px;
}

.salary-card::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 48%, transparent);
  opacity: 0.45;
}

.salary-card > * {
  position: relative;
  z-index: 1;
}

.salary-card--results {
  padding-top: 8px;
}

.salary-card__divider {
  height: 1px;
  background: var(--color-border-subtle);
  margin: 8px 0;
}

.salary-page__reset {
  margin-top: 8px;
  --color: var(--color-text-muted);
}

.salary-page__save {
  margin-top: 12px;
}

.salary-page__feedback {
  margin: 8px 0 0;
  font-size: var(--font-size-sm);
}

.salary-page__feedback--success {
  color: var(--ion-color-success, #2dd36f);
}

.salary-page__feedback--error {
  color: var(--ion-color-danger, #eb445a);
}

.salary-page__aguinaldo-hint {
  margin: 8px 0 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.4;
}

.salary-page__aguinaldo-meta {
  margin: 4px 0 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.salary-page__aguinaldo-meta--warn {
  color: var(--color-warning);
}

.salary-page__aguinaldo-link {
  display: inline-block;
  margin-top: 8px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>

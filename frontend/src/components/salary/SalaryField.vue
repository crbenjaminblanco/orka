<template>
  <label class="salary-field">
    <span class="salary-field__label">{{ label }}</span>
    <ion-input
      class="salary-field__input font-mono-amount"
      type="number"
      :value="String(modelValue)"
      inputmode="decimal"
      :step="step"
      :min="min"
      :max="max"
      @ion-input="onInput"
      @ion-blur="onBlur"
    />
  </label>
</template>

<script setup>
import { IonInput } from '@ionic/vue'

const props = defineProps({
  label: { type: String, required: true },
  modelValue: { type: Number, required: true },
  step: { type: [Number, String], default: 1 },
  min: { type: Number, default: undefined },
  max: { type: Number, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

function clamp(value) {
  let next = value
  if (props.min != null) next = Math.max(props.min, next)
  if (props.max != null) next = Math.min(props.max, next)
  return next
}

function onInput(event) {
  const raw = event.detail.value
  if (raw === '' || raw == null) return

  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return

  emit('update:modelValue', clamp(parsed))
}

function onBlur(event) {
  const raw = event.target?.value
  if (raw === '' || raw == null) {
    emit('update:modelValue', props.min ?? props.modelValue)
    return
  }

  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) {
    emit('update:modelValue', props.min ?? props.modelValue)
    return
  }

  emit('update:modelValue', clamp(parsed))
}
</script>

<style scoped>
.salary-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}

.salary-field:last-of-type {
  margin-bottom: 0;
}

.salary-field__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
}

.salary-field__input {
  --background: color-mix(in srgb, var(--color-bg-muted) 88%, var(--color-primary-muted));
  --padding-start: 12px;
  --padding-end: 12px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border));
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 30%, transparent);
}
</style>

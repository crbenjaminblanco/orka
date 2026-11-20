<template>
  <div class="list-organize" role="group" :aria-label="t('list.organize')">
    <div class="list-organize__fields">
      <label class="list-organize__field">
        <span class="list-organize__label">{{ t('list.groupBy') }}</span>
        <select
          class="list-organize__select"
          :value="groupKey"
          @change="onGroupChange"
        >
          <option v-for="key in groupOptions" :key="key" :value="key">
            {{ t(`list.group.${key}`) }}
          </option>
        </select>
      </label>

      <label class="list-organize__field">
        <span class="list-organize__label">{{ t('list.sortBy') }}</span>
        <select
          class="list-organize__select"
          :value="sortKey"
          @change="onSortChange"
        >
          <option v-for="key in sortOptions" :key="key" :value="key">
            {{ t(`list.sort.${key}`) }}
          </option>
        </select>
      </label>
    </div>

    <button
      type="button"
      class="list-organize__dir"
      :aria-label="sortDir === 'asc' ? t('list.ascending') : t('list.descending')"
      :title="sortDir === 'asc' ? t('list.ascending') : t('list.descending')"
      @click="onDirClick"
    >
      <ion-icon :icon="sortDir === 'asc' ? arrowUpOutline : arrowDownOutline" aria-hidden="true" />
    </button>

    <label v-if="showPayDateToggle" class="list-organize__check">
      <input
        type="checkbox"
        class="list-organize__checkbox"
        :checked="byPayDate"
        @change="onPayDateChange"
      />
      <span>{{ t('list.byPayDate') }}</span>
    </label>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonIcon } from '@ionic/vue'
import { arrowDownOutline, arrowUpOutline } from 'ionicons/icons'
import { GROUP_KEYS, SORT_KEYS } from '@/utils/listOrganize'

const props = defineProps({
  transactionType: {
    type: String,
    required: true,
    validator: (v) => ['expense', 'income', 'loan'].includes(v),
  },
  groupKey: { type: String, required: true },
  sortKey: { type: String, required: true },
  sortDir: {
    type: String,
    required: true,
    validator: (v) => ['asc', 'desc'].includes(v),
  },
  byPayDate: { type: Boolean, default: false },
})

const emit = defineEmits(['update:groupKey', 'update:sortKey', 'update:sortDir', 'update:byPayDate'])

const { t } = useI18n()

const groupOptions = computed(() => GROUP_KEYS[props.transactionType] || GROUP_KEYS.expense)
const sortOptions = computed(() => SORT_KEYS[props.transactionType] || SORT_KEYS.expense)
const showPayDateToggle = computed(
  () => props.transactionType === 'expense' || props.transactionType === 'loan',
)

function onGroupChange(event) {
  emit('update:groupKey', event.target.value)
}

function onSortChange(event) {
  emit('update:sortKey', event.target.value)
}

function onDirClick() {
  emit('update:sortDir', props.sortDir === 'asc' ? 'desc' : 'asc')
}

function onPayDateChange(event) {
  emit('update:byPayDate', event.target.checked)
}
</script>

<style scoped>
.list-organize {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-2);
  margin: 0 0 var(--layout-stack);
  padding: var(--space-1);
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  border-radius: var(--radius-xl);
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--color-primary-muted) 40%, var(--color-bg-muted)) 0%,
      var(--color-bg-muted) 70%
    );
  box-shadow:
    0 6px 16px color-mix(in srgb, var(--color-primary) 6%, transparent),
    inset 0 1px 0 color-mix(in srgb, #ffffff 40%, transparent);
}

.list-organize__fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-1);
  flex: 1 1 auto;
  min-width: 0;
}

.list-organize__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.list-organize__label {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  padding-inline: var(--space-2);
}

.list-organize__select {
  appearance: none;
  width: 100%;
  min-height: var(--layout-control-height);
  padding: 0 var(--space-7) 0 var(--space-3);
  border: 1px solid color-mix(in srgb, var(--color-primary) 8%, transparent);
  border-radius: var(--radius-full);
  background:
    linear-gradient(45deg, transparent 50%, var(--color-text-muted) 50%) calc(100% - 14px) / 5px 5px no-repeat,
    linear-gradient(135deg, var(--color-text-muted) 50%, transparent 50%) calc(100% - 9px) / 5px 5px no-repeat,
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-bg-elevated) 92%, var(--color-primary-muted)) 0%,
      var(--color-bg-elevated) 100%
    );
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  box-shadow:
    0 4px 12px color-mix(in srgb, var(--color-primary) 5%, transparent),
    var(--shadow-sm);
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.list-organize__select:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.list-organize__dir {
  appearance: none;
  flex: 0 0 auto;
  width: var(--layout-control-height);
  height: var(--layout-control-height);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid color-mix(in srgb, var(--color-primary) 14%, transparent);
  border-radius: var(--radius-full);
  background:
    radial-gradient(
      circle at 30% 20%,
      color-mix(in srgb, var(--color-primary-muted) 70%, transparent),
      var(--color-bg-elevated) 70%
    );
  color: var(--color-primary);
  box-shadow:
    0 4px 12px color-mix(in srgb, var(--color-primary) 8%, transparent),
    var(--shadow-sm);
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.list-organize__dir:active {
  transform: scale(0.94);
}

.list-organize__dir:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.list-organize__dir ion-icon {
  font-size: var(--font-size-lg);
}

.list-organize__check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: 1 1 100%;
  min-height: var(--layout-touch-target);
  padding: 0 var(--space-3);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.list-organize__checkbox {
  width: 1.1rem;
  height: 1.1rem;
  flex-shrink: 0;
  accent-color: var(--color-primary);
  cursor: pointer;
}
</style>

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
})

const emit = defineEmits(['update:groupKey', 'update:sortKey', 'update:sortDir'])

const { t } = useI18n()

const groupOptions = computed(() => GROUP_KEYS[props.transactionType] || GROUP_KEYS.expense)
const sortOptions = computed(() => SORT_KEYS[props.transactionType] || SORT_KEYS.expense)

function onGroupChange(event) {
  emit('update:groupKey', event.target.value)
}

function onSortChange(event) {
  emit('update:sortKey', event.target.value)
}

function onDirClick() {
  emit('update:sortDir', props.sortDir === 'asc' ? 'desc' : 'asc')
}
</script>

<style scoped>
.list-organize {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin: 0 0 14px;
  padding: 10px;
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  border-radius: 16px;
  background: color-mix(in srgb, var(--color-bg-muted) 50%, var(--color-bg-elevated));
}

.list-organize__fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
}

.list-organize__field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.list-organize__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  padding-inline: 2px;
}

.list-organize__select {
  appearance: none;
  width: 100%;
  min-height: var(--layout-touch-target);
  padding: 0 28px 0 12px;
  border: 1px solid var(--color-border-subtle);
  border-radius: 12px;
  background:
    linear-gradient(45deg, transparent 50%, var(--color-text-muted) 50%) calc(100% - 14px) / 5px 5px no-repeat,
    linear-gradient(135deg, var(--color-text-muted) 50%, transparent 50%) calc(100% - 9px) / 5px 5px no-repeat,
    var(--color-bg-elevated);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
}

.list-organize__select:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.list-organize__dir {
  appearance: none;
  flex: 0 0 auto;
  width: var(--layout-touch-target);
  height: var(--layout-touch-target);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--color-border-subtle);
  border-radius: 12px;
  background: var(--color-bg-elevated);
  color: var(--color-primary);
  cursor: pointer;
}

.list-organize__dir:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.list-organize__dir ion-icon {
  font-size: var(--font-size-lg);
}

@media (min-width: 640px) {
  .list-organize {
    padding: 12px;
    gap: 10px;
  }

  .list-organize__fields {
    gap: 10px;
  }

  .list-organize__label {
    font-size: var(--font-size-xs);
  }
}
</style>

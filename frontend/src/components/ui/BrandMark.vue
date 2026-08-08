<template>
  <div class="brand-mark" :class="[`brand-mark--${size}`]">
    <img
      class="brand-mark__icon"
      src="/favicon.svg"
      width="40"
      height="40"
      alt=""
      decoding="async"
    >
    <span v-if="showWordmark" class="brand-mark__word">Orka</span>
  </div>
</template>

<script setup>
defineProps({
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md', 'lg'].includes(v),
  },
  showWordmark: { type: Boolean, default: true },
})
</script>

<style scoped>
.brand-mark {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.brand-mark__icon {
  display: block;
  flex-shrink: 0;
  /* Transparent glyph — no tile, no shadow (mobile app mark) */
  border-radius: 0;
  box-shadow: none;
  background: transparent;
}

.brand-mark__word {
  font-family: var(--font-family-ui);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  line-height: 1;
}

.brand-mark--sm .brand-mark__icon {
  width: 30px;
  height: 30px;
}

.brand-mark--sm .brand-mark__word {
  font-size: var(--font-size-base);
}

.brand-mark--md .brand-mark__icon {
  width: 40px;
  height: 40px;
}

.brand-mark--md .brand-mark__word {
  font-size: var(--font-size-xl);
}

.brand-mark--lg .brand-mark__icon {
  width: 72px;
  height: 72px;
}

.brand-mark--lg .brand-mark__word {
  font-size: var(--font-size-3xl);
}
</style>

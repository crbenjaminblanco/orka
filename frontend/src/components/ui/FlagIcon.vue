<template>
  <span class="flag-icon" :class="[`flag-icon--${size}`]" aria-hidden="true">
    <!-- Spain -->
    <svg v-if="code === 'es'" viewBox="0 0 24 16" xmlns="http://www.w3.org/2000/svg">
      <rect width="24" height="16" rx="2" fill="#c60b1e" />
      <rect y="4" width="24" height="8" fill="#ffc400" />
    </svg>
    <!-- United States (English) -->
    <svg v-else-if="code === 'en'" viewBox="0 0 24 16" xmlns="http://www.w3.org/2000/svg">
      <rect width="24" height="16" rx="2" fill="#b22234" />
      <rect y="1.23" width="24" height="1.23" fill="#fff" />
      <rect y="3.69" width="24" height="1.23" fill="#fff" />
      <rect y="6.15" width="24" height="1.23" fill="#fff" />
      <rect y="8.62" width="24" height="1.23" fill="#fff" />
      <rect y="11.08" width="24" height="1.23" fill="#fff" />
      <rect y="13.54" width="24" height="1.23" fill="#fff" />
      <rect width="10" height="8.6" rx="1" fill="#3c3b6e" />
    </svg>
  </span>
</template>

<script setup>
defineProps({
  code: {
    type: String,
    required: true,
    validator: (v) => ['es', 'en'].includes(v),
  },
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md'].includes(v),
  },
})
</script>

<style scoped>
.flag-icon {
  display: inline-flex;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08);
  line-height: 0;
}

.flag-icon svg {
  display: block;
  width: 100%;
  height: 100%;
}

.flag-icon--sm {
  width: 18px;
  height: 12px;
}

.flag-icon--md {
  width: 22px;
  height: 15px;
}
</style>

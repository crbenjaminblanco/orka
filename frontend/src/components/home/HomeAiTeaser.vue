<template>
  <section
    class="ai-teaser"
    role="button"
    tabindex="0"
    :aria-label="t('home.ai.openAria')"
    @click="openChat()"
    @keydown.enter.prevent="openChat()"
    @keydown.space.prevent="openChat()"
  >
    <div class="ai-teaser__glow" aria-hidden="true" />
    <header class="ai-teaser__head">
      <div class="ai-teaser__titles">
        <p class="ai-teaser__kicker">{{ t('home.ai.kicker') }}</p>
        <h2 class="ai-teaser__title">{{ t('home.ai.teaser.title') }}</h2>
        <p class="ai-teaser__lead">{{ t('home.ai.teaser.lead') }}</p>
      </div>
      <span class="ai-teaser__mark" aria-hidden="true">
        <ion-icon :icon="sparklesOutline" />
      </span>
    </header>

    <div class="ai-teaser__chips" role="list">
      <button
        v-for="chip in chips"
        :key="chip.id"
        type="button"
        class="ai-teaser__chip"
        role="listitem"
        @click.stop="openChat(chip.prompt)"
      >
        {{ chip.label }}
      </button>
    </div>

    <span class="ai-teaser__cta" aria-hidden="true">
      <span>{{ t('home.ai.teaser.cta') }}</span>
      <ion-icon :icon="arrowForwardOutline" />
    </span>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonIcon } from '@ionic/vue'
import { arrowForwardOutline, sparklesOutline } from 'ionicons/icons'

const emit = defineEmits(['ask'])

const { t } = useI18n()

const chips = computed(() => [
  {
    id: 'ants',
    label: t('home.ai.teaser.chips.ants'),
    prompt: t('home.ai.teaser.prompts.ants'),
  },
  {
    id: 'left',
    label: t('home.ai.teaser.chips.left'),
    prompt: t('home.ai.teaser.prompts.left'),
  },
  {
    id: 'fx',
    label: t('home.ai.teaser.chips.fx'),
    prompt: t('home.ai.teaser.prompts.fx'),
  },
])

function openChat(prompt = '') {
  emit('ask', prompt)
}
</script>

<style scoped>
.ai-teaser {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: 100%;
  box-sizing: border-box;
  padding: var(--space-4) var(--layout-card-padding);
  border-radius: var(--layout-card-radius);
  border: 1px solid color-mix(in srgb, var(--color-primary) 16%, var(--color-border-subtle));
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--color-primary) 10%, var(--color-bg-elevated)),
      var(--color-bg-elevated) 42%,
      color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-elevated))
    );
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition:
    border-color var(--duration-fast, 160ms) ease,
    transform var(--duration-fast, 160ms) ease;
}

.ai-teaser:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.ai-teaser:active {
  transform: scale(0.995);
}

@media (hover: hover) and (pointer: fine) {
  .ai-teaser:hover {
    border-color: color-mix(in srgb, var(--color-primary) 32%, var(--color-border-subtle));
  }
}

.ai-teaser__glow {
  pointer-events: none;
  position: absolute;
  inset: auto -20% -40% auto;
  width: 12rem;
  height: 12rem;
  border-radius: 999px;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--color-accent) 22%, transparent),
    transparent 68%
  );
}

.ai-teaser__head {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.ai-teaser__kicker {
  margin: 0;
  font-size: 0.68rem;
  font-weight: 650;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-primary);
}

.ai-teaser__title {
  margin: 0.2rem 0 0;
  font-size: 1.15rem;
  font-weight: 650;
  line-height: 1.25;
  color: var(--color-text);
}

.ai-teaser__lead {
  margin: 0.35rem 0 0;
  font-size: 0.88rem;
  line-height: 1.4;
  color: var(--color-text-muted);
}

.ai-teaser__mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-primary) 12%, transparent);
  color: var(--color-primary);
}

.ai-teaser__mark ion-icon {
  font-size: 1.2rem;
}

.ai-teaser__chips {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.ai-teaser__chip {
  appearance: none;
  border: 1px solid color-mix(in srgb, var(--color-primary) 18%, var(--color-border));
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-bg) 82%, transparent);
  color: var(--color-text);
  font: inherit;
  font-size: 0.8rem;
  font-weight: 550;
  padding: 0.4rem 0.75rem;
  cursor: pointer;
  transition:
    background var(--duration-fast, 160ms) ease,
    border-color var(--duration-fast, 160ms) ease,
    transform var(--duration-fast, 160ms) ease;
}

.ai-teaser__chip:active {
  transform: scale(0.98);
}

@media (hover: hover) and (pointer: fine) {
  .ai-teaser__chip:hover {
    border-color: color-mix(in srgb, var(--color-primary) 35%, var(--color-border));
    background: color-mix(in srgb, var(--color-primary) 8%, var(--color-bg));
  }
}

.ai-teaser__cta {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  align-self: flex-start;
  min-height: var(--layout-touch-target, 2.75rem);
  padding: 0.55rem 0.95rem;
  border-radius: 999px;
  background: var(--color-primary);
  color: var(--color-on-primary, #fff);
  font-size: 0.88rem;
  font-weight: 600;
  box-shadow: var(--shadow-sm);
  pointer-events: none;
}

.ai-teaser__cta ion-icon {
  font-size: 1rem;
}
</style>

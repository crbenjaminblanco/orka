<template>
  <ion-page>
    <ion-content class="login-page" :fullscreen="true">
      <div class="login-page__container">
        <header class="login-page__hero">
          <BrandMark size="lg" />
          <p class="login-page__subtitle">{{ t('auth.subtitle') }}</p>
        </header>

        <ion-segment v-model="mode" class="login-page__segment">
          <ion-segment-button value="signin">
            <ion-label>{{ t('auth.signIn') }}</ion-label>
          </ion-segment-button>
          <ion-segment-button value="signup">
            <ion-label>{{ t('auth.signUp') }}</ion-label>
          </ion-segment-button>
        </ion-segment>

        <form class="login-page__form" @submit.prevent="onSubmit">
          <ion-item lines="none" class="login-page__field">
            <ion-input
              v-model="email"
              type="email"
              :label="t('auth.email')"
              label-placement="stacked"
              autocomplete="email"
              required
            />
          </ion-item>

          <ion-item lines="none" class="login-page__field">
            <ion-input
              v-model="password"
              type="password"
              :label="t('auth.password')"
              label-placement="stacked"
              autocomplete="current-password"
              required
            />
          </ion-item>

          <ion-item v-if="mode === 'signup' && needsConfirmation" lines="none" class="login-page__field">
            <ion-input
              v-model="confirmationCode"
              type="text"
              :label="t('auth.confirmationCode')"
              label-placement="stacked"
              required
            />
          </ion-item>

          <p v-if="errorMessage" class="login-page__error">{{ errorMessage }}</p>
          <p v-if="infoMessage" class="login-page__info">{{ infoMessage }}</p>

          <ion-button expand="block" type="submit" class="login-page__submit" :disabled="loading">
            {{ submitLabel }}
          </ion-button>
        </form>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  IonPage,
  IonContent,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonItem,
  IonInput,
  IonButton,
} from '@ionic/vue'
import BrandMark from '@/components/ui/BrandMark.vue'
import { useAuth } from '@/composables/useAuth'

const { t } = useI18n()
const router = useRouter()
const { login, register, confirmRegistration, loading } = useAuth()

const mode = ref('signin')
const email = ref('')
const password = ref('')
const confirmationCode = ref('')
const needsConfirmation = ref(false)
const errorMessage = ref('')
const infoMessage = ref('')

const submitLabel = computed(() => {
  if (mode.value === 'signup' && needsConfirmation.value) {
    return t('auth.confirmAccount')
  }
  return mode.value === 'signup' ? t('auth.createAccount') : t('auth.signIn')
})

async function onSubmit() {
  errorMessage.value = ''
  infoMessage.value = ''

  try {
    if (mode.value === 'signin') {
      await login(email.value.trim(), password.value)
      router.replace('/tabs/home')
      return
    }

    if (needsConfirmation.value) {
      await confirmRegistration(email.value.trim(), confirmationCode.value.trim())
      infoMessage.value = t('auth.confirmedNowSignIn')
      mode.value = 'signin'
      needsConfirmation.value = false
      return
    }

    const result = await register(email.value.trim(), password.value)
    if (result.nextStep.signUpStep === 'CONFIRM_SIGN_UP') {
      needsConfirmation.value = true
      infoMessage.value = t('auth.checkEmailForCode')
      return
    }

    await login(email.value.trim(), password.value)
    router.replace('/tabs/home')
  } catch (error) {
    errorMessage.value = error?.message ?? t('auth.genericError')
  }
}
</script>

<style scoped>
.login-page {
  --background: transparent;
}

.login-page__container {
  max-width: 28rem;
  margin: 0 auto;
  padding: 56px 20px 40px;
  animation: login-rise var(--duration-normal) var(--ease-out);
}

.login-page__hero {
  position: relative;
  margin-bottom: 28px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: var(--space-5) var(--space-4);
  border-radius: var(--layout-card-radius);
  border: 1px solid color-mix(in srgb, var(--color-primary) 14%, var(--color-border-subtle));
  background:
    radial-gradient(
      ellipse 90% 80% at 0% 0%,
      color-mix(in srgb, var(--color-primary) 16%, transparent),
      transparent 55%
    ),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--color-primary-muted) 50%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 60%
    );
  box-shadow:
    0 12px 28px color-mix(in srgb, var(--color-primary) 10%, transparent),
    var(--shadow-sm);
  overflow: hidden;
}

.login-page__hero::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 50%, transparent);
  opacity: 0.5;
}

.login-page__subtitle {
  position: relative;
  z-index: 1;
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  max-width: 18rem;
  line-height: var(--line-height-normal);
}

.login-page__segment {
  margin-bottom: 20px;
  padding: 3px;
  border-radius: var(--radius-full);
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  background: color-mix(in srgb, var(--color-primary-muted) 30%, var(--color-bg-muted));
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 35%, transparent);
}

.login-page__form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.login-page__field {
  --background: color-mix(in srgb, var(--color-bg-elevated) 92%, var(--color-primary-muted));
  border: 1px solid color-mix(in srgb, var(--color-primary) 12%, var(--color-border));
  border-radius: var(--layout-card-radius);
  box-shadow:
    0 6px 16px color-mix(in srgb, var(--color-primary) 6%, transparent),
    var(--shadow-sm);
  overflow: hidden;
}

.login-page__submit {
  --background: var(--color-primary);
  --background-activated: var(--color-primary-hover);
  --background-hover: var(--color-primary-hover);
  margin-top: 4px;
  min-height: 48px;
  border-radius: var(--radius-full);
  box-shadow: 0 8px 20px color-mix(in srgb, var(--color-primary) 28%, transparent);
}

.login-page__error {
  color: var(--color-expense);
  font-size: var(--font-size-sm);
  margin: 0;
}

.login-page__info {
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  margin: 0;
}

@keyframes login-rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .login-page__container {
    animation: none;
  }
}
</style>

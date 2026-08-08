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
  margin-bottom: 28px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.login-page__subtitle {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  max-width: 18rem;
  line-height: var(--line-height-normal);
}

.login-page__segment {
  margin-bottom: 20px;
}

.login-page__form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.login-page__field {
  --background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.login-page__submit {
  --background: var(--color-primary);
  --background-activated: var(--color-primary-hover);
  --background-hover: var(--color-primary-hover);
  margin-top: 4px;
  min-height: 48px;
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

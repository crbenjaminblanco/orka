import { ref, computed } from 'vue'
import {
  signIn,
  signUp,
  signOut,
  confirmSignUp,
  getCurrentUser,
  fetchAuthSession,
} from 'aws-amplify/auth'
import { isAuthConfigured } from '@/config/amplify'

const user = ref(null)
const loading = ref(false)
const initialized = ref(false)

export function useAuth() {
  const isConfigured = computed(() => isAuthConfigured())
  const isAuthenticated = computed(() => Boolean(user.value))

  async function initAuth() {
    if (!isAuthConfigured()) {
      initialized.value = true
      return
    }

    loading.value = true
    try {
      user.value = await getCurrentUser()
    } catch {
      user.value = null
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  async function getAccessToken() {
    if (!isAuthConfigured()) return null

    const session = await fetchAuthSession()
    return session.tokens?.accessToken?.toString() ?? null
  }

  async function login(email, password) {
    loading.value = true
    try {
      const result = await signIn({ username: email, password })
      if (result.isSignedIn) {
        user.value = await getCurrentUser()
      }
      return result
    } finally {
      loading.value = false
    }
  }

  async function register(email, password) {
    return signUp({
      username: email,
      password,
      options: {
        userAttributes: { email },
      },
    })
  }

  async function confirmRegistration(email, code) {
    return confirmSignUp({ username: email, confirmationCode: code })
  }

  async function logout() {
    if (isAuthConfigured()) {
      await signOut()
    }
    user.value = null
  }

  return {
    user,
    loading,
    initialized,
    isConfigured,
    isAuthenticated,
    initAuth,
    getAccessToken,
    login,
    register,
    confirmRegistration,
    logout,
  }
}

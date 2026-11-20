import { inject, provide, ref } from 'vue'

const KEY = Symbol('assistantOverlay')

export function provideAssistantOverlay() {
  const isOpen = ref(false)
  const seedPrompt = ref('')

  function openChat(prompt = '') {
    seedPrompt.value = String(prompt || '').trim()
    isOpen.value = true
  }

  function closeChat() {
    isOpen.value = false
  }

  const api = { isOpen, seedPrompt, openChat, closeChat }
  provide(KEY, api)
  return api
}

export function useAssistantOverlay() {
  return inject(KEY, null)
}

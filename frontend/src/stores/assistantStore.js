import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'orka.assistant.chats.v1'
const MAX_CHATS = 40
const MAX_MESSAGES = 80

function createId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `chat_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

function blankChat(title = '') {
  const now = Date.now()
  return {
    id: createId(),
    title: title || '',
    createdAt: now,
    updatedAt: now,
    messages: [],
  }
}

function titleFromText(text) {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return ''
  return cleaned.length > 42 ? `${cleaned.slice(0, 42).trim()}…` : cleaned
}

function loadPersisted() {
  if (typeof localStorage === 'undefined') {
    return { chats: [], activeChatId: null }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { chats: [], activeChatId: null }
    const parsed = JSON.parse(raw)
    const chats = Array.isArray(parsed?.chats)
      ? parsed.chats
          .filter((chat) => chat && typeof chat.id === 'string')
          .map((chat) => ({
            id: chat.id,
            title: String(chat.title || ''),
            createdAt: Number(chat.createdAt) || Date.now(),
            updatedAt: Number(chat.updatedAt) || Date.now(),
            messages: Array.isArray(chat.messages)
              ? chat.messages
                  .filter((msg) => msg && (msg.role === 'user' || msg.role === 'assistant'))
                  .map((msg) => ({
                    id: typeof msg.id === 'string' ? msg.id : createId(),
                    role: msg.role,
                    text: String(msg.text || ''),
                    at: Number(msg.at) || undefined,
                  }))
                  .slice(-MAX_MESSAGES)
              : [],
          }))
          .slice(0, MAX_CHATS)
      : []
    const activeChatId =
      typeof parsed?.activeChatId === 'string' && chats.some((c) => c.id === parsed.activeChatId)
        ? parsed.activeChatId
        : chats[0]?.id || null
    return { chats, activeChatId }
  } catch {
    return { chats: [], activeChatId: null }
  }
}

export const useAssistantStore = defineStore('assistant', () => {
  const initial = loadPersisted()
  const chats = ref(initial.chats)
  const activeChatId = ref(initial.activeChatId)

  const sortedChats = computed(() =>
    [...chats.value].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
  )

  const activeChat = computed(
    () => chats.value.find((chat) => chat.id === activeChatId.value) || null,
  )

  const activeMessages = computed(() => activeChat.value?.messages || [])

  function persist() {
    if (typeof localStorage === 'undefined') return
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          chats: chats.value.slice(0, MAX_CHATS),
          activeChatId: activeChatId.value,
        }),
      )
    } catch {
      /* quota / private mode */
    }
  }

  watch([chats, activeChatId], persist, { deep: true })

  function findChat(id) {
    return chats.value.find((chat) => chat.id === id) || null
  }

  function ensureActiveChat() {
    if (activeChat.value) return activeChat.value
    const chat = blankChat()
    chats.value = [chat, ...chats.value].slice(0, MAX_CHATS)
    activeChatId.value = chat.id
    return chat
  }

  function createChat({ activate = true, title = '' } = {}) {
    const chat = blankChat(title)
    chats.value = [chat, ...chats.value].slice(0, MAX_CHATS)
    if (activate) activeChatId.value = chat.id
    return chat
  }

  /** New empty thread, or reuse current empty one. */
  function startFreshChat() {
    const current = activeChat.value
    if (current && current.messages.length === 0) {
      activeChatId.value = current.id
      return current
    }
    return createChat({ activate: true })
  }

  function selectChat(id) {
    if (!findChat(id)) return false
    activeChatId.value = id
    return true
  }

  function deleteChat(id) {
    const next = chats.value.filter((chat) => chat.id !== id)
    chats.value = next
    if (activeChatId.value === id) {
      activeChatId.value = next[0]?.id || null
    }
    if (!activeChatId.value) ensureActiveChat()
  }

  function appendMessage(role, text, chatId = activeChatId.value) {
    const chat = findChat(chatId) || ensureActiveChat()
    const message = {
      id: createId(),
      role,
      text: String(text || '').trim(),
      at: Date.now(),
    }
    if (!message.text) return null

    chat.messages = [...chat.messages, message].slice(-MAX_MESSAGES)
    chat.updatedAt = message.at
    if (!chat.title && role === 'user' && message.text) {
      chat.title = titleFromText(message.text)
    }
    return message
  }

  function popLastMessage(chatId = activeChatId.value) {
    const chat = findChat(chatId)
    if (!chat || chat.messages.length === 0) return null
    const removed = chat.messages[chat.messages.length - 1]
    chat.messages = chat.messages.slice(0, -1)
    chat.updatedAt = Date.now()
    return removed
  }

  function historyForApi(chatId = activeChatId.value) {
    const chat = findChat(chatId)
    if (!chat) return []
    return chat.messages.slice(0, -1).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      text: msg.text,
    }))
  }

  function renameChat(id, title) {
    const chat = findChat(id)
    if (!chat) return
    chat.title = titleFromText(title) || chat.title
    chat.updatedAt = Date.now()
  }

  return {
    chats,
    activeChatId,
    sortedChats,
    activeChat,
    activeMessages,
    ensureActiveChat,
    createChat,
    startFreshChat,
    selectChat,
    deleteChat,
    appendMessage,
    popLastMessage,
    historyForApi,
    renameChat,
  }
})

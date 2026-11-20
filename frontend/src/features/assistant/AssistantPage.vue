<template>
  <div class="assistant-page">
    <div class="assistant-page__content">
      <div class="assistant-page__shell">
        <header class="assistant-page__header">
          <div class="assistant-page__header-glass">
            <div class="assistant-page__header-copy">
              <span class="assistant-page__status" :data-ready="configured && statusLoaded">
                <ion-icon :icon="sparklesOutline" aria-hidden="true" />
                {{ configured && statusLoaded ? t('home.ai.replyName') : '…' }}
              </span>
              <h1 class="assistant-page__title">{{ pageTitle }}</h1>
            </div>
            <div class="assistant-page__header-actions">
              <button
                type="button"
                class="assistant-page__icon-btn"
                :aria-label="t('home.ai.openChats')"
                @click="chatsOpen = true"
              >
                <ion-icon :icon="chatbubblesOutline" aria-hidden="true" />
                <span
                  v-if="savedChatCount > 0"
                  class="assistant-page__badge"
                  aria-hidden="true"
                >
                  {{ savedChatCount > 9 ? '9+' : savedChatCount }}
                </span>
              </button>
              <button
                type="button"
                class="assistant-page__icon-btn assistant-page__icon-btn--accent"
                :aria-label="t('home.ai.newChat')"
                :disabled="busy"
                @click="onNewChat"
              >
                <ion-icon :icon="createOutline" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="assistant-page__icon-btn"
                :aria-label="t('common.close')"
                @click="emit('close')"
              >
                <ion-icon :icon="closeOutline" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        <div
          ref="scrollerEl"
          class="assistant-page__thread"
          :class="{ 'assistant-page__thread--welcome': messages.length === 0 && !busy }"
          aria-live="polite"
          @scroll.passive="onThreadScroll"
        >
          <div v-if="!configured && statusLoaded" class="assistant-page__banner">
            {{ t('home.ai.notConfigured') }}
          </div>

          <div v-else-if="messages.length === 0" class="assistant-page__empty">
            <div class="assistant-page__empty-hero" aria-hidden="true">
              <div class="assistant-page__empty-orb">
                <ion-icon :icon="sparklesOutline" />
              </div>
            </div>
            <p class="assistant-page__empty-title">{{ t('home.ai.teaser.title') }}</p>
            <p class="assistant-page__empty-lead">{{ t('home.ai.teaser.lead') }}</p>
            <div class="assistant-page__suggestions">
              <button
                v-for="chip in chips"
                :key="chip.id"
                type="button"
                class="assistant-page__suggestion"
                :disabled="busy || (!configured && statusLoaded)"
                @click="send(chip.prompt)"
              >
                <span class="assistant-page__suggestion-label">{{ chip.label }}</span>
                <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
              </button>
            </div>
          </div>

          <template v-else>
            <article
              v-for="(msg, index) in messages"
              :key="msg.id || messageKey(msg, index)"
              class="assistant-page__turn"
              :class="[
                `assistant-page__turn--${msg.role}`,
                { 'assistant-page__turn--enter': isFreshMessage(msg, index) },
              ]"
            >
              <div class="assistant-page__bubble">
                <p v-if="msg.role === 'assistant'" class="assistant-page__role">
                  <ion-icon :icon="sparklesOutline" aria-hidden="true" />
                  <span>{{ t('home.ai.replyName') }}</span>
                </p>
                <div
                  v-if="msg.role === 'assistant'"
                  class="assistant-page__body assistant-page__body--md"
                  v-html="formatChatMarkdown(msg.text)"
                />
                <div v-else class="assistant-page__body assistant-page__body--user">
                  {{ msg.text }}
                </div>
              </div>
            </article>
          </template>

          <div
            v-if="!statusLoaded"
            class="assistant-page__turn assistant-page__turn--assistant"
            aria-hidden="true"
          >
            <div class="assistant-page__bubble">
              <p class="assistant-page__role assistant-page__role--busy">
                <ion-icon :icon="sparklesOutline" aria-hidden="true" />
                <span>{{ t('home.ai.replyName') }}</span>
              </p>
              <div class="assistant-page__thinking">
                <div class="assistant-page__thinking-panel">
                  <span class="assistant-page__thinking-shimmer" aria-hidden="true">
                    <i /><i />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div
            v-else-if="listening || sending"
            class="assistant-page__turn assistant-page__turn--assistant assistant-page__turn--busy"
            aria-live="polite"
          >
            <div class="assistant-page__bubble">
              <p class="assistant-page__role assistant-page__role--busy">
                <ion-icon :icon="sparklesOutline" aria-hidden="true" />
                <span>{{ t('home.ai.replyName') }}</span>
              </p>
              <div
                class="assistant-page__thinking"
                :class="{ 'assistant-page__thinking--listen': listening }"
              >
                <div class="assistant-page__thinking-panel">
                  <div class="assistant-page__thinking-status">
                    <span
                      v-if="listening"
                      class="assistant-page__thinking-wave"
                      aria-hidden="true"
                    >
                      <i /><i /><i /><i /><i />
                    </span>
                    <span
                      v-else
                      class="assistant-page__thinking-dots"
                      aria-hidden="true"
                    >
                      <i /><i /><i />
                    </span>
                    <span class="assistant-page__thinking-label">
                      {{ listening ? t('home.ai.listening') : thinkingLabel }}
                    </span>
                  </div>
                  <span
                    v-if="!listening"
                    class="assistant-page__thinking-shimmer"
                    aria-hidden="true"
                  >
                    <i /><i />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div v-if="errorText" class="assistant-page__error" role="alert">
            <p class="assistant-page__error-text">{{ errorText }}</p>
            <button
              type="button"
              class="assistant-page__error-dismiss"
              :aria-label="t('common.close')"
              @click="errorText = ''"
            >
              <ion-icon :icon="closeOutline" aria-hidden="true" />
            </button>
          </div>
          <div ref="threadEndEl" class="assistant-page__thread-end" aria-hidden="true" />
        </div>

        <div class="assistant-page__dock">
          <button
            v-if="showJumpLatest"
            type="button"
            class="assistant-page__jump"
            :aria-label="t('home.ai.jumpLatest')"
            @click="jumpToLatest"
          >
            <ion-icon :icon="chevronDownOutline" aria-hidden="true" />
            <span>{{ t('home.ai.jumpLatest') }}</span>
          </button>

          <form class="assistant-page__composer" @submit.prevent="send()">
            <div class="assistant-page__composer-inner">
              <button
                v-if="speechSupported"
                type="button"
                class="assistant-page__mic"
                :class="{ 'assistant-page__mic--active': listening }"
                :disabled="busy || (!configured && statusLoaded)"
                :aria-label="listening ? t('home.ai.stopVoice') : t('home.ai.startVoice')"
                :aria-pressed="listening"
                @click="toggleListen"
              >
                <ion-icon :icon="listening ? stopCircleOutline : micOutline" aria-hidden="true" />
              </button>
              <textarea
                ref="inputEl"
                v-model="draft"
                class="assistant-page__input"
                rows="1"
                :placeholder="listening ? t('home.ai.listening') : t('home.ai.placeholder')"
                :disabled="busy || listening || (!configured && statusLoaded)"
                maxlength="2000"
                @input="resizeInput"
                @keydown.enter.exact.prevent="send()"
              />
              <button
                type="submit"
                class="assistant-page__send"
                :class="{ 'assistant-page__send--ready': Boolean(draft.trim()) && !busy }"
                :disabled="busy || listening || !draft.trim() || (!configured && statusLoaded)"
              >
                <ion-icon :icon="arrowUpOutline" aria-hidden="true" />
                <span class="sr-only">{{ t('home.ai.send') }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <ion-modal
      class="assistant-chats-modal"
      :class="{ 'assistant-chats-modal--card': isDesktop }"
      :is-open="chatsOpen"
      :breakpoints="isDesktop ? undefined : [0, 0.62, 0.92]"
      :initial-breakpoint="isDesktop ? undefined : 0.62"
      :expand-to-scroll="isDesktop ? undefined : false"
      :handle="!isDesktop"
      handle-behavior="cycle"
      @didDismiss="chatsOpen = false"
    >
      <div class="sheet-modal assistant-chats" :class="{ 'sheet-modal--card': isDesktop }">
        <header class="sheet-modal__header">
          <div class="sheet-modal__titles">
            <h2 class="sheet-modal__title">{{ t('home.ai.chats') }}</h2>
            <p class="sheet-modal__subtitle">{{ t('home.ai.chatsHint') }}</p>
          </div>
          <button
            type="button"
            class="sheet-modal__done"
            @click="chatsOpen = false"
          >
            {{ t('common.close') }}
          </button>
        </header>

        <div class="sheet-modal__body">
          <button
            type="button"
            class="sheet-modal__row assistant-chats__compose"
            :disabled="busy"
            @click="onNewChatFromSheet"
          >
            <span class="sheet-modal__row-icon" aria-hidden="true">
              <ion-icon :icon="createOutline" />
            </span>
            <span class="sheet-modal__row-copy">
              <span class="sheet-modal__row-label">{{ t('home.ai.newChat') }}</span>
              <span class="sheet-modal__row-hint">{{ t('home.ai.newChatHint') }}</span>
            </span>
          </button>

          <p v-if="store.sortedChats.length === 0" class="assistant-chats__empty">
            {{ t('home.ai.chatsEmpty') }}
          </p>

          <ul v-else class="assistant-chats__list" role="list">
            <li
              v-for="chat in store.sortedChats"
              :key="chat.id"
              class="assistant-chats__row"
            >
              <button
                type="button"
                class="sheet-modal__row assistant-chats__item"
                :class="{ 'sheet-modal__row--active': chat.id === store.activeChatId }"
                @click="onSelectChat(chat.id)"
              >
                <span class="sheet-modal__row-icon" aria-hidden="true">
                  <ion-icon :icon="chatbubblesOutline" />
                </span>
                <span class="sheet-modal__row-copy">
                  <span class="sheet-modal__row-label">
                    {{ chat.title || t('home.ai.untitledChat') }}
                  </span>
                  <span class="sheet-modal__row-hint">
                    {{ t('home.ai.messagesCount', { count: chat.messages.length }) }}
                  </span>
                </span>
              </button>
              <button
                type="button"
                class="assistant-chats__delete"
                :aria-label="t('home.ai.deleteChat')"
                :disabled="busy"
                @click="onDeleteChat(chat.id)"
              >
                <ion-icon :icon="trashOutline" aria-hidden="true" />
              </button>
            </li>
          </ul>
        </div>
      </div>
    </ion-modal>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonIcon, IonModal } from '@ionic/vue'
import {
  arrowForwardOutline,
  arrowUpOutline,
  chatbubblesOutline,
  chevronDownOutline,
  closeOutline,
  createOutline,
  micOutline,
  sparklesOutline,
  stopCircleOutline,
  trashOutline,
} from 'ionicons/icons'
import { fetchAiStatus, fetchMe, postAiChat } from '@/services/financeApi'
import { periodFilter } from '@/composables/usePeriodFilter'
import { useAssistantStore } from '@/stores/assistantStore'
import { useAssistantOverlay } from '@/composables/useAssistantOverlay'
import { formatChatMarkdown } from '@/utils/formatChatMarkdown'
import { DESKTOP_SHELL_MQ } from '@/constants/breakpoints'

const emit = defineEmits(['close'])

const NEAR_BOTTOM_PX = 80
const SCROLL_MS = 320

const { t, tm, locale } = useI18n()
const store = useAssistantStore()
const overlay = useAssistantOverlay()

const draft = ref('')
const sending = ref(false)
const listening = ref(false)
const configured = ref(false)
const statusLoaded = ref(false)
const errorText = ref('')
const chatsOpen = ref(false)
const userName = ref('')
const stickToBottom = ref(true)
const scrollerEl = ref(null)
const threadEndEl = ref(null)
const inputEl = ref(null)
const thinkingHintIndex = ref(0)
const isDesktop = ref(
  typeof window !== 'undefined' ? window.matchMedia(DESKTOP_SHELL_MQ).matches : false,
)

let recognition = null
let pendingSeed = ''
let scrollRaf = 0
let thinkingHintTimer = 0
let desktopMediaQuery = null

function onDesktopMediaChange(event) {
  isDesktop.value = event.matches
}

const thinkingLabel = computed(() => {
  const hints = tm('home.ai.thinkingHints')
  if (Array.isArray(hints) && hints.length) {
    const idx = thinkingHintIndex.value % hints.length
    return String(hints[idx] || t('home.ai.thinking'))
  }
  return t('home.ai.thinking')
})

function clearThinkingHints() {
  if (thinkingHintTimer) {
    window.clearInterval(thinkingHintTimer)
    thinkingHintTimer = 0
  }
  thinkingHintIndex.value = 0
}

function startThinkingHints() {
  clearThinkingHints()
  thinkingHintTimer = window.setInterval(() => {
    thinkingHintIndex.value += 1
  }, 2200)
}

watch(sending, (isSending) => {
  if (isSending) startThinkingHints()
  else clearThinkingHints()
})

watch(locale, () => {
  thinkingHintIndex.value = 0
})
let programmaticScrollUntil = 0
const freshKeyMap = ref({})

store.ensureActiveChat()

const messages = computed(() => store.activeMessages)
const busy = computed(() => sending.value)

const pageTitle = computed(() => {
  const name = userName.value.trim()
  if (name) return t('home.greeting', { name })
  return t('home.greetingFallback')
})

const showJumpLatest = computed(
  () =>
    !stickToBottom.value &&
    messages.value.length > 0 &&
    !listening.value &&
    !sending.value,
)

const savedChatCount = computed(
  () => store.sortedChats.filter((chat) => chat.messages.length > 0).length,
)

const speechSupported = computed(() => {
  if (typeof window === 'undefined') return false
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
})

const speechLang = computed(() => (locale.value === 'en' ? 'en-US' : 'es-CR'))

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

function messageKey(msg, index) {
  return msg?.id || `${msg?.at || 'x'}-${msg?.role}-${index}`
}

function isFreshMessage(msg, index) {
  return Boolean(freshKeyMap.value[messageKey(msg, index)])
}

function markFresh(msg, index) {
  const key = messageKey(msg, index)
  freshKeyMap.value = { ...freshKeyMap.value, [key]: true }
  window.setTimeout(() => {
    const next = { ...freshKeyMap.value }
    delete next[key]
    freshKeyMap.value = next
  }, 520)
}

async function presentReply(fullText, chatId) {
  const text = String(fullText || '').trim()
  if (!text) return

  const replyMsg = store.appendMessage('assistant', text, chatId)
  if (replyMsg) {
    const replyIndex = store.activeMessages.length - 1
    markFresh(replyMsg, replyIndex)
  }
  stickToBottom.value = true
  await scrollToBottom({ smooth: true, force: true })
  nextTick(() => inputEl.value?.focus?.())
}

function distanceFromBottom(el) {
  return el.scrollHeight - el.scrollTop - el.clientHeight
}

function syncStickFromScroll() {
  const el = scrollerEl.value
  if (!el) return
  if (Date.now() < programmaticScrollUntil) {
    stickToBottom.value = true
    return
  }
  stickToBottom.value = distanceFromBottom(el) <= NEAR_BOTTOM_PX
}

function onThreadScroll() {
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  scrollRaf = requestAnimationFrame(syncStickFromScroll)
}

async function scrollToBottom({ smooth = true, force = false } = {}) {
  if (!force && !stickToBottom.value) return

  await nextTick()
  await new Promise((resolve) => requestAnimationFrame(() => resolve()))

  const el = scrollerEl.value
  if (!el) return

  const useSmooth =
    smooth &&
    !(typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  stickToBottom.value = true
  programmaticScrollUntil = Date.now() + (useSmooth ? SCROLL_MS : 40) + 40

  const top = el.scrollHeight
  if (typeof el.scrollTo === 'function') {
    el.scrollTo({ top, behavior: useSmooth ? 'smooth' : 'auto' })
  } else {
    el.scrollTop = top
  }
}

function jumpToLatest() {
  scrollToBottom({ smooth: true, force: true })
}

function resizeInput() {
  const el = inputEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 128)}px`
}

async function loadUser() {
  try {
    const me = await fetchMe()
    userName.value = String(me?.nombre || '').trim()
  } catch {
    userName.value = ''
  }
}

async function loadStatus() {
  try {
    const status = await fetchAiStatus()
    configured.value = Boolean(status?.configured)
  } catch {
    configured.value = false
  } finally {
    statusLoaded.value = true
  }
}

function ensureRecognition() {
  if (recognition || !speechSupported.value) return recognition
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  recognition = new SpeechRecognition()
  recognition.continuous = false
  recognition.interimResults = true
  recognition.maxAlternatives = 1

  recognition.onstart = () => {
    listening.value = true
    errorText.value = ''
  }

  recognition.onresult = (event) => {
    let interim = ''
    let finalText = ''
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const piece = event.results[i][0]?.transcript || ''
      if (event.results[i].isFinal) finalText += piece
      else interim += piece
    }
    const next = (finalText || interim).trim()
    if (next) {
      draft.value = next
      nextTick(resizeInput)
    }
  }

  recognition.onerror = (event) => {
    listening.value = false
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      errorText.value = t('home.ai.voiceDenied')
    } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
      errorText.value = t('home.ai.voiceError')
    }
  }

  recognition.onend = () => {
    listening.value = false
  }

  return recognition
}

function stopListening() {
  if (!recognition) {
    listening.value = false
    return
  }
  try {
    recognition.stop()
  } catch {
    /* already stopped */
  }
  listening.value = false
}

function toggleListen() {
  if (listening.value) {
    stopListening()
    return
  }
  if (sending.value || (!configured.value && statusLoaded.value)) return

  const rec = ensureRecognition()
  if (!rec) {
    errorText.value = t('home.ai.voiceUnsupported')
    return
  }

  errorText.value = ''
  rec.lang = speechLang.value
  try {
    rec.start()
  } catch {
    errorText.value = t('home.ai.voiceError')
    listening.value = false
  }
}

function onNewChat() {
  if (busy.value) return
  stopListening()
  errorText.value = ''
  store.startFreshChat()
  draft.value = ''
  stickToBottom.value = true
  nextTick(() => {
    resizeInput()
    inputEl.value?.focus?.()
  })
}

function onNewChatFromSheet() {
  onNewChat()
  chatsOpen.value = false
}

function onSelectChat(id) {
  if (busy.value) return
  store.selectChat(id)
  errorText.value = ''
  chatsOpen.value = false
  stickToBottom.value = true
  nextTick(async () => {
    await scrollToBottom({ smooth: false, force: true })
    inputEl.value?.focus?.()
  })
}

function onDeleteChat(id) {
  if (busy.value) return
  store.deleteChat(id)
  errorText.value = ''
}

async function send(overrideText) {
  const text = String(overrideText ?? draft.value).trim()
  if (!text || busy.value || listening.value) return

  stopListening()
  errorText.value = ''
  store.ensureActiveChat()
  const chatId = store.activeChatId
  store.appendMessage('user', text, chatId)

  const userIndex = store.activeMessages.length - 1
  const userMsg = store.activeMessages[userIndex]
  if (userMsg) markFresh(userMsg, userIndex)

  draft.value = ''
  nextTick(resizeInput)
  sending.value = true
  await scrollToBottom({ smooth: true, force: true })

  try {
    const history = store.historyForApi(chatId)
    const filter = {
      granularity: periodFilter.granularity,
      year: periodFilter.year,
      month: periodFilter.month,
      day: periodFilter.day,
      week: periodFilter.week,
      weekYear: periodFilter.weekYear,
      quarter: periodFilter.quarter,
    }

    const result = await postAiChat({
      message: text,
      history,
      filter,
      locale: locale.value === 'en' ? 'en' : 'es',
    })

    await presentReply(result.reply, chatId)
    sending.value = false
  } catch (error) {
    if (
      error?.code === 'quota_exceeded' ||
      /quota_exceeded|exceeded your current quota/i.test(error?.message || '')
    ) {
      errorText.value = t('home.ai.quotaExceeded')
    } else if (
      error?.code === 'network_error' ||
      /network|failed to fetch|aborted|context canceled/i.test(error?.message || '')
    ) {
      errorText.value = t('home.ai.networkError')
    } else {
      errorText.value = error?.message || t('home.ai.error')
    }
    // Keep the user turn — popping it made an empty chat feel like a full reset.
    sending.value = false
    await scrollToBottom({ smooth: true, force: false })
  }
}

async function consumeSeedPrompt() {
  const prompt = String(overlay?.seedPrompt.value || '').trim()
  if (!prompt) return
  if (overlay) overlay.seedPrompt.value = ''
  store.startFreshChat()
  pendingSeed = prompt
  if (statusLoaded.value) {
    const next = pendingSeed
    pendingSeed = ''
    await send(next)
  }
}

watch([configured, statusLoaded], async () => {
  if (!pendingSeed || !statusLoaded.value) return
  if (!configured.value) {
    draft.value = pendingSeed
    pendingSeed = ''
    nextTick(resizeInput)
    return
  }
  const next = pendingSeed
  pendingSeed = ''
  await send(next)
})

watch(
  () => overlay?.seedPrompt.value,
  () => {
    consumeSeedPrompt()
  },
)

watch(
  () => store.activeChatId,
  async () => {
    stickToBottom.value = true
    await scrollToBottom({ smooth: false, force: true })
  },
)

watch(sending, async (busySending) => {
  if (busySending) await scrollToBottom({ smooth: true, force: true })
})

watch(locale, () => {
  if (recognition) recognition.lang = speechLang.value
})

onMounted(async () => {
  desktopMediaQuery = window.matchMedia(DESKTOP_SHELL_MQ)
  isDesktop.value = desktopMediaQuery.matches
  desktopMediaQuery.addEventListener('change', onDesktopMediaChange)

  store.ensureActiveChat()
  await Promise.all([loadStatus(), loadUser()])
  await consumeSeedPrompt()
  await scrollToBottom({ smooth: false, force: true })
  nextTick(() => {
    resizeInput()
    inputEl.value?.focus?.()
  })
})

onBeforeUnmount(() => {
  stopListening()
  recognition = null
  clearThinkingHints()
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  desktopMediaQuery?.removeEventListener('change', onDesktopMediaChange)
  desktopMediaQuery = null
})
</script>

<style scoped>
.assistant-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.assistant-page__content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  --assistant-glass: color-mix(in srgb, var(--color-bg-elevated) 72%, transparent);
  --assistant-stroke: color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  background:
    radial-gradient(
      90% 55% at 12% -8%,
      color-mix(in srgb, var(--color-primary) 14%, transparent),
      transparent 58%
    ),
    radial-gradient(
      70% 45% at 88% 8%,
      color-mix(in srgb, var(--color-accent) 12%, transparent),
      transparent 52%
    ),
    radial-gradient(
      60% 40% at 50% 100%,
      color-mix(in srgb, var(--color-loan) 7%, transparent),
      transparent 55%
    ),
    var(--color-bg);
}

.assistant-page__shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  max-width: none;
  margin: 0 auto;
  padding:
    var(--space-3)
    var(--layout-page-padding-x, 1rem)
    calc(var(--space-3) + env(safe-area-inset-bottom, 0px));
  box-sizing: border-box;
}

.assistant-page__header {
  flex-shrink: 0;
  padding: 0 0 var(--space-3);
  z-index: 3;
}

.assistant-page__header-glass {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: 0.7rem 0.85rem;
  border-radius: 1.35rem;
  background: var(--assistant-glass);
  border: 1px solid var(--assistant-stroke);
  backdrop-filter: blur(18px) saturate(1.15);
  -webkit-backdrop-filter: blur(18px) saturate(1.15);
  box-shadow: var(--shadow-sm);
}

.assistant-page__header-copy {
  min-width: 0;
}

.assistant-page__status {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-bottom: 0.25rem;
  font-size: 0.68rem;
  font-weight: 650;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.assistant-page__status ion-icon {
  font-size: 0.85rem;
  color: var(--color-accent);
}

.assistant-page__status[data-ready='true'] {
  color: var(--color-accent);
}

.assistant-page__title {
  margin: 0;
  font-size: clamp(1.05rem, 3.2vw, 1.28rem);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.assistant-page__header-actions {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  flex-shrink: 0;
  padding: 0.15rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-bg-muted) 55%, transparent);
}

.assistant-page__icon-btn {
  appearance: none;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.4rem;
  height: 2.4rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--color-primary);
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out);
}

.assistant-page__icon-btn--accent {
  background: var(--color-primary);
  color: var(--color-text-inverse);
  box-shadow: 0 8px 18px color-mix(in srgb, var(--color-primary) 22%, transparent);
}

.assistant-page__icon-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.assistant-page__icon-btn:active:not(:disabled) {
  transform: scale(0.96);
}

.assistant-page__icon-btn ion-icon {
  font-size: 1.1rem;
}

.assistant-page__badge {
  position: absolute;
  top: -0.1rem;
  right: -0.05rem;
  min-width: 1rem;
  height: 1rem;
  padding: 0 0.25rem;
  border-radius: 999px;
  background: var(--color-accent);
  color: var(--color-text-inverse);
  font-size: 0.6rem;
  font-weight: 700;
  line-height: 1rem;
  text-align: center;
}

.assistant-page__thread {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-2) var(--space-3) var(--space-4);
  box-sizing: border-box;
  scrollbar-gutter: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  mask-image: linear-gradient(to bottom, transparent 0, #000 12px, #000 calc(100% - 18px), transparent 100%);
}

.assistant-page__thread--welcome {
  overflow: hidden;
  mask-image: none;
}

.assistant-page__thread-end {
  height: 0.5rem;
  width: 100%;
  flex-shrink: 0;
}

.assistant-page__empty {
  margin: auto 0;
  padding: var(--space-3) var(--space-2) var(--space-2);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
  animation: assistant-rise 480ms var(--ease-out) both;
}

.assistant-page__empty-hero {
  display: none;
}

.assistant-page__empty-hero::before {
  content: '';
  position: absolute;
  inset: -1.4rem;
  border-radius: 999px;
  background:
    radial-gradient(
      circle,
      color-mix(in srgb, var(--color-accent) 18%, transparent),
      transparent 68%
    );
  filter: blur(2px);
  animation: assistant-pulse 3.2s var(--ease-out) infinite;
}

.assistant-page__empty-orb {
  position: relative;
  display: grid;
  place-items: center;
  width: 4.4rem;
  height: 4.4rem;
  border-radius: 999px;
  color: var(--color-primary);
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--color-bg-elevated) 92%, var(--color-primary)),
      color-mix(in srgb, var(--color-primary-muted) 70%, var(--color-bg-elevated))
    );
  border: 1px solid var(--assistant-stroke);
  box-shadow: var(--shadow-md);
}

.assistant-page__empty-orb ion-icon {
  font-size: 1.7rem;
}

.assistant-page__empty-title {
  margin: 0;
  font-size: clamp(1.4rem, 4.2vw, 1.8rem);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.assistant-page__empty-lead {
  margin: 0.6rem 0 0;
  max-width: 26rem;
  font-size: 0.95rem;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.assistant-page__suggestions {
  display: flex;
  flex-direction: column;
  width: min(100%, 28rem);
  gap: 0.6rem;
  margin-top: var(--space-6);
  box-sizing: border-box;
}

.assistant-page__suggestion {
  appearance: none;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 0.85rem;
  width: 100%;
  text-align: left;
  border: 1px solid var(--assistant-stroke);
  border-radius: 1.15rem;
  background: var(--assistant-glass);
  color: var(--color-text);
  font: inherit;
  font-size: 0.95rem;
  font-weight: 500;
  padding: 0.95rem 1.05rem;
  cursor: pointer;
  backdrop-filter: blur(14px);
  box-shadow: var(--shadow-sm);
  transition:
    transform var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.assistant-page__suggestion-label {
  min-width: 0;
}

.assistant-page__suggestion ion-icon {
  color: var(--color-accent);
  font-size: 1rem;
  flex-shrink: 0;
  opacity: 0.85;
  transition: transform var(--duration-fast) var(--ease-out);
}

.assistant-page__suggestion:active:not(:disabled) {
  transform: scale(0.985);
}

.assistant-page__suggestion:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

@media (hover: hover) and (pointer: fine) {
  .assistant-page__suggestion:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--color-accent) 30%, var(--color-border));
    background: var(--color-bg-elevated);
    box-shadow: var(--shadow-md);
  }

  .assistant-page__suggestion:hover:not(:disabled) ion-icon {
    transform: translateX(2px);
  }
}

.assistant-page__turn {
  display: flex;
  gap: 0.7rem;
  max-width: 100%;
}

.assistant-page__turn--enter {
  animation: assistant-rise 320ms var(--ease-out) both;
}

.assistant-page__turn--user {
  justify-content: flex-end;
}

.assistant-page__turn--assistant {
  justify-content: flex-start;
  align-items: flex-start;
}

.assistant-page__bubble {
  min-width: 0;
  max-width: min(100%, 44rem);
}

.assistant-page__turn--user .assistant-page__bubble {
  max-width: min(100%, 34rem);
}

.assistant-page__role {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0 0 0.45rem;
  font-size: 0.72rem;
  font-weight: 650;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-accent);
}

.assistant-page__role ion-icon {
  font-size: 0.95rem;
}

.assistant-page__role--busy ion-icon {
  animation: assistant-sparkle 1.6s var(--ease-out) infinite;
}

.assistant-page__body {
  font-size: 1.02rem;
  line-height: 1.62;
  color: var(--color-text);
}

.assistant-page__body--user {
  padding: 0.85rem 1.05rem;
  border-radius: 1.3rem 1.3rem 0.45rem 1.3rem;
  background: linear-gradient(
    155deg,
    var(--color-primary),
    color-mix(in srgb, var(--color-primary) 78%, var(--color-accent))
  );
  color: var(--color-text-inverse);
  white-space: pre-wrap;
  word-break: break-word;
  box-shadow: 0 12px 28px color-mix(in srgb, var(--color-primary) 20%, transparent);
}

.assistant-page__body--md {
  padding: 0.85rem 1rem;
  border-radius: 1.3rem 1.3rem 1.3rem 0.45rem;
  background: var(--assistant-glass);
  border: 1px solid var(--assistant-stroke);
  backdrop-filter: blur(12px);
  box-shadow: var(--shadow-sm);
  word-break: break-word;
}

.assistant-page__body--md :deep(p) {
  margin: 0 0 0.8rem;
}

.assistant-page__body--md :deep(p:last-child) {
  margin-bottom: 0;
}

.assistant-page__body--md :deep(ul),
.assistant-page__body--md :deep(ol) {
  margin: 0 0 0.8rem;
  padding-left: 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.assistant-page__body--md :deep(li) {
  margin: 0;
}

.assistant-page__body--md :deep(strong) {
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.assistant-page__body--md :deep(em) {
  font-style: italic;
  color: var(--color-text-muted);
}

.assistant-page__body--md :deep(code) {
  font-family: var(--font-family-mono);
  font-size: 0.88em;
  padding: 0.08rem 0.35rem;
  border-radius: 0.4rem;
  background: color-mix(in srgb, var(--color-primary) 8%, var(--color-bg-elevated));
}

.assistant-page__body--md :deep(.chat-table-wrap) {
  margin: 0.45rem 0 0.85rem;
  max-width: 100%;
  overflow-x: clip;
  border-radius: 0.95rem;
  border: 1px solid color-mix(in srgb, var(--color-primary) 12%, var(--color-border-subtle));
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--color-primary) 4%, var(--color-bg-elevated)),
      var(--color-bg-elevated)
    );
}

.assistant-page__body--md :deep(.chat-table) {
  width: 100%;
  max-width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 0.84rem;
  line-height: 1.35;
}

.assistant-page__body--md :deep(.chat-table th),
.assistant-page__body--md :deep(.chat-table td) {
  padding: 0.45rem 0.55rem;
  border-bottom: 1px solid color-mix(in srgb, var(--color-border-subtle) 85%, transparent);
  text-align: left;
  vertical-align: top;
  overflow-wrap: anywhere;
  word-break: break-word;
  white-space: normal;
  hyphens: auto;
}

.assistant-page__body--md :deep(.chat-table th) {
  font-size: 0.68rem;
  font-weight: 650;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  background: color-mix(in srgb, var(--color-primary) 6%, transparent);
}

.assistant-page__body--md :deep(.chat-table__cell--label) {
  width: auto;
}

.assistant-page__body--md :deep(.chat-table__cell--value),
.assistant-page__body--md :deep(.chat-table__cell--num) {
  width: 6.5rem;
  white-space: nowrap;
  overflow-wrap: normal;
  word-break: normal;
  font-variant-numeric: tabular-nums;
  font-family: var(--font-family-ui);
  font-weight: 600;
  text-align: right;
  vertical-align: middle;
}

.assistant-page__body--md :deep(.chat-table--compact .chat-table__cell--label) {
  width: calc(100% - 6.5rem);
}

.assistant-page__body--md :deep(.chat-table tr:last-child td) {
  border-bottom: none;
}

.assistant-page__body--md :deep(.chat-table tbody tr:nth-child(even) td) {
  background: color-mix(in srgb, var(--color-primary) 5%, transparent);
}

.assistant-page__body--md :deep(.chat-table tbody tr:nth-child(odd) td) {
  background: transparent;
}

.assistant-page__body--md :deep(.chat-table__row--total td) {
  border-top: 1px solid color-mix(in srgb, var(--color-primary) 18%, var(--color-border-subtle));
  background: color-mix(in srgb, var(--color-primary) 10%, var(--color-bg-elevated));
  font-weight: 650;
}

@media (min-width: 640px) {
  .assistant-page__body--md :deep(.chat-table) {
    font-size: 0.88rem;
  }

  .assistant-page__body--md :deep(.chat-table th),
  .assistant-page__body--md :deep(.chat-table td) {
    padding: 0.5rem 0.65rem;
  }

  .assistant-page__body--md :deep(.chat-table__cell--value),
  .assistant-page__body--md :deep(.chat-table__cell--num) {
    width: 7.25rem;
  }

  .assistant-page__body--md :deep(.chat-table--compact .chat-table__cell--label) {
    width: calc(100% - 7.25rem);
  }
}

.assistant-page__thinking {
  display: block;
  animation: assistant-rise 280ms var(--ease-out) both;
}

.assistant-page__thinking-panel {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-width: min(100%, 14rem);
  max-width: 100%;
  padding: 0.85rem 1rem;
  border-radius: 1.3rem 1.3rem 1.3rem 0.45rem;
  background: var(--assistant-glass);
  border: 1px solid var(--assistant-stroke);
  backdrop-filter: blur(12px);
  box-shadow: var(--shadow-sm);
}

.assistant-page__thinking--listen .assistant-page__thinking-panel {
  border-color: color-mix(in srgb, var(--color-accent) 28%, var(--assistant-stroke));
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--color-accent) 8%, var(--assistant-glass)),
      var(--assistant-glass)
    );
}

.assistant-page__thinking-status {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  min-height: 1.25rem;
}

.assistant-page__thinking-label {
  font-size: 0.9rem;
  font-weight: 550;
  letter-spacing: 0.01em;
  color: var(--color-text-secondary);
  background: linear-gradient(
    100deg,
    var(--color-text-muted) 20%,
    var(--color-text) 45%,
    var(--color-text-muted) 70%
  );
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: assistant-shimmer-text 2.4s linear infinite;
}

.assistant-page__thinking-dots {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  flex-shrink: 0;
}

.assistant-page__thinking-dots i {
  width: 0.38rem;
  height: 0.38rem;
  border-radius: 999px;
  background: var(--color-accent);
  box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-accent) 35%, transparent);
  animation: assistant-dot 1.15s var(--ease-out) infinite;
}

.assistant-page__thinking-dots i:nth-child(2) {
  animation-delay: 0.16s;
}

.assistant-page__thinking-dots i:nth-child(3) {
  animation-delay: 0.32s;
}

.assistant-page__thinking-wave {
  display: inline-flex;
  align-items: flex-end;
  gap: 0.18rem;
  height: 0.95rem;
  flex-shrink: 0;
}

.assistant-page__thinking-wave i {
  display: block;
  width: 0.18rem;
  height: 0.35rem;
  border-radius: 999px;
  background: var(--color-accent);
  transform-origin: center bottom;
  animation: assistant-wave 0.9s ease-in-out infinite;
}

.assistant-page__thinking-wave i:nth-child(1) { animation-delay: 0s; height: 0.35rem; }
.assistant-page__thinking-wave i:nth-child(2) { animation-delay: 0.1s; height: 0.55rem; }
.assistant-page__thinking-wave i:nth-child(3) { animation-delay: 0.2s; height: 0.8rem; }
.assistant-page__thinking-wave i:nth-child(4) { animation-delay: 0.3s; height: 0.5rem; }
.assistant-page__thinking-wave i:nth-child(5) { animation-delay: 0.4s; height: 0.4rem; }

.assistant-page__thinking-shimmer {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.assistant-page__thinking-shimmer i {
  display: block;
  height: 0.55rem;
  border-radius: 999px;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--color-primary) 6%, var(--color-bg-muted)) 0%,
    color-mix(in srgb, var(--color-primary) 14%, var(--color-bg-elevated)) 45%,
    color-mix(in srgb, var(--color-primary) 6%, var(--color-bg-muted)) 100%
  );
  background-size: 220% 100%;
  animation: assistant-shimmer-bar 1.6s ease-in-out infinite;
}

.assistant-page__thinking-shimmer i:first-child {
  width: 88%;
}

.assistant-page__thinking-shimmer i:last-child {
  width: 62%;
  animation-delay: 0.18s;
}

.assistant-page__banner,
.assistant-page__error {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0;
  padding: 0.85rem 1rem;
  border-radius: 1rem;
  border: 1px solid color-mix(in srgb, var(--color-warning) 22%, var(--color-border-subtle));
  background: color-mix(in srgb, var(--color-warning) 8%, var(--color-bg-elevated));
  color: var(--color-text-secondary);
  font-size: 0.9rem;
  line-height: 1.45;
  animation: assistant-rise 280ms var(--ease-out) both;
}

.assistant-page__error-text {
  margin: 0;
}

.assistant-page__error-dismiss {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.8rem;
  height: 1.8rem;
  flex-shrink: 0;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-expense) 10%, transparent);
  color: var(--color-text-secondary);
  cursor: pointer;
}

.assistant-page__dock {
  position: relative;
  z-index: 4;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: var(--space-2) var(--space-2) 0;
  box-sizing: border-box;
  background:
    linear-gradient(
      to top,
      color-mix(in srgb, var(--color-bg) 92%, transparent) 35%,
      transparent
    );
}

.assistant-page__jump {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  min-height: 2rem;
  padding: 0.35rem 0.8rem;
  border: 1px solid var(--assistant-stroke);
  border-radius: 999px;
  background: var(--assistant-glass);
  color: var(--color-primary);
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(12px);
  animation: assistant-rise 280ms var(--ease-out) both;
}

.assistant-page__jump ion-icon {
  font-size: 0.95rem;
}

.assistant-page__composer {
  width: 100%;
}

.assistant-page__composer-inner {
  display: flex;
  align-items: flex-end;
  gap: 0.4rem;
  padding: 0.55rem 0.55rem 0.55rem 0.7rem;
  border-radius: 1.45rem;
  border: 1px solid var(--assistant-stroke);
  background: var(--assistant-glass);
  backdrop-filter: blur(18px) saturate(1.12);
  -webkit-backdrop-filter: blur(18px) saturate(1.12);
  box-shadow:
    var(--shadow-md),
    0 0 0 1px color-mix(in srgb, var(--color-bg-elevated) 40%, transparent) inset;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.assistant-page__composer-inner:focus-within {
  border-color: color-mix(in srgb, var(--color-accent) 34%, var(--color-border));
  box-shadow:
    var(--shadow-md),
    var(--shadow-focus);
}

.assistant-page__input {
  flex: 1;
  min-width: 0;
  max-height: 8rem;
  resize: none;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: 1rem;
  line-height: 1.45;
  padding: 0.55rem 0.25rem;
}

.assistant-page__input::placeholder {
  color: var(--color-text-muted);
}

.assistant-page__mic,
.assistant-page__send {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.55rem;
  height: 2.55rem;
  flex-shrink: 0;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    opacity var(--duration-fast) var(--ease-out);
}

.assistant-page__mic {
  background: color-mix(in srgb, var(--color-bg-muted) 70%, transparent);
  color: var(--color-primary);
}

.assistant-page__mic--active {
  background: color-mix(in srgb, var(--color-accent) 16%, var(--color-bg-elevated));
  color: var(--color-accent);
}

.assistant-page__send {
  background: color-mix(in srgb, var(--color-bg-muted) 80%, transparent);
  color: var(--color-text-muted);
}

.assistant-page__send--ready {
  background: var(--color-primary);
  color: var(--color-text-inverse);
  box-shadow: 0 10px 20px color-mix(in srgb, var(--color-primary) 24%, transparent);
}

.assistant-page__mic:disabled,
.assistant-page__send:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.assistant-page__mic:active:not(:disabled),
.assistant-page__send:active:not(:disabled) {
  transform: scale(0.96);
}

.assistant-page__mic ion-icon,
.assistant-page__send ion-icon {
  font-size: 1.15rem;
}

.assistant-chats__compose {
  margin-bottom: var(--space-2);
}

.assistant-chats__empty {
  margin: 0;
  padding: var(--space-5) var(--space-2);
  color: var(--color-text-muted);
  text-align: center;
  font-size: var(--font-size-sm);
}

.assistant-chats__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.assistant-chats__row {
  display: flex;
  align-items: stretch;
  gap: var(--space-2);
  min-width: 0;
}

.assistant-chats__item {
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
}

.assistant-chats__item .sheet-modal__row-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.assistant-chats__delete {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  align-self: center;
  width: var(--layout-touch-target);
  height: var(--layout-touch-target);
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  border-radius: var(--radius-md);
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition:
    color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out);
}

.assistant-chats__delete ion-icon {
  font-size: 1.15rem;
}

.assistant-chats__delete:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.assistant-chats__delete:not(:disabled):active {
  transform: scale(0.96);
}

@media (hover: hover) and (pointer: fine) {
  .assistant-chats__delete:not(:disabled):hover {
    color: var(--color-expense);
    border-color: color-mix(in srgb, var(--color-expense) 28%, var(--color-border-subtle));
    background: color-mix(in srgb, var(--color-expense) 8%, var(--color-bg-elevated));
  }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@keyframes assistant-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes assistant-dot {
  0%,
  80%,
  100% {
    opacity: 0.28;
    transform: translateY(0) scale(0.92);
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-accent) 0%, transparent);
  }
  40% {
    opacity: 1;
    transform: translateY(-3px) scale(1);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--color-accent) 18%, transparent);
  }
}

@keyframes assistant-pulse {
  0%,
  100% {
    opacity: 0.55;
    transform: scale(0.96);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes assistant-sparkle {
  0%,
  100% {
    transform: scale(1) rotate(0deg);
    opacity: 0.75;
  }
  40% {
    transform: scale(1.12) rotate(-8deg);
    opacity: 1;
  }
  70% {
    transform: scale(1.05) rotate(6deg);
    opacity: 0.9;
  }
}

@keyframes assistant-shimmer-text {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: -100% 0;
  }
}

@keyframes assistant-shimmer-bar {
  0% {
    background-position: 100% 0;
    opacity: 0.55;
  }
  50% {
    opacity: 0.95;
  }
  100% {
    background-position: -100% 0;
    opacity: 0.55;
  }
}

@keyframes assistant-wave {
  0%,
  100% {
    transform: scaleY(0.45);
    opacity: 0.45;
  }
  50% {
    transform: scaleY(1);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .assistant-page__turn--enter,
  .assistant-page__thinking,
  .assistant-page__error,
  .assistant-page__jump,
  .assistant-page__empty,
  .assistant-page__empty-hero::before {
    animation: none;
  }

  .assistant-page__role--busy ion-icon,
  .assistant-page__thinking-dots i,
  .assistant-page__thinking-wave i,
  .assistant-page__thinking-label,
  .assistant-page__thinking-shimmer i {
    animation: none;
  }

  .assistant-page__thinking-dots i,
  .assistant-page__thinking-wave i {
    opacity: 0.7;
  }

  .assistant-page__thinking-label {
    color: var(--color-text-secondary);
    background: none;
    -webkit-background-clip: unset;
    background-clip: unset;
  }
}

@media (min-width: 1024px) {
  .assistant-page__shell {
    max-width: none;
    padding: var(--space-3);
  }

  .assistant-page__body {
    font-size: 1.05rem;
  }

  .assistant-page__suggestions {
    width: min(100%, 32rem);
  }

  .assistant-page__bubble {
    max-width: min(100%, 48rem);
  }
}
</style>

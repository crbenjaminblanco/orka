/**
 * Orka Assistant — Gemini agent with finance tools.
 */

import { z } from 'zod'
import { env } from '../config/env.js'
import { buildAiSystemPrompt } from '../lib/aiSystemPrompt.js'
import { executeAiTool, getGeminiToolsPayload } from '../lib/aiTools.js'
import { describePeriodFilter, normalizeFilter } from '../lib/dateFilter.js'
import { prettifyAssistantReply } from '../lib/prettifyAssistantReply.js'

const MAX_TOOL_ROUNDS = 5
const DEFAULT_MODEL = 'gemini-flash-lite-latest'

const periodFilterSchema = z
  .object({
    granularity: z.string().optional(),
    year: z.union([z.string(), z.number()]).optional(),
    month: z.union([z.string(), z.number()]).optional(),
    day: z.union([z.string(), z.number()]).optional(),
    week: z.union([z.string(), z.number()]).optional(),
    weekYear: z.union([z.string(), z.number()]).optional(),
    quarter: z.union([z.string(), z.number()]).optional(),
    fromYear: z.union([z.string(), z.number()]).optional(),
  })
  .optional()
  .default({})

const chatBodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        text: z.string().trim().max(4000),
      }),
    )
    .max(16)
    .optional()
    .default([]),
  filter: periodFilterSchema,
  locale: z.enum(['es', 'en']).optional().default('es'),
})

// ——— Errors ———

export class AiConfigError extends Error {
  constructor(message) {
    super(message)
    this.name = 'AiConfigError'
    this.status = 503
  }
}

export class AiUpstreamError extends Error {
  constructor(message, status = 502) {
    super(message)
    this.name = 'AiUpstreamError'
    this.status = status
  }
}

export function isAiConfigured() {
  return Boolean(env.GEMINI_API_KEY?.trim())
}

function geminiModel() {
  return env.GEMINI_MODEL || DEFAULT_MODEL
}

// ——— Contents ———

function buildHistoryContents(history) {
  return (history || [])
    .filter((turn) => turn?.text)
    .map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    }))
}

function buildUserTurn({ message, uiFilter, locale }) {
  const filter = normalizeFilter(uiFilter || {})
  const todayIso = new Date().toISOString().slice(0, 10)

  return {
    role: 'user',
    parts: [
      {
        text: [
          `Hoy: ${todayIso}`,
          `Idioma preferido: ${locale}`,
          'Periodo sugerido por la UI (usalo solo si la pregunta no indica otro rango):',
          JSON.stringify({
            etiqueta: describePeriodFilter(filter, locale),
            filtro: filter,
          }),
          '',
          'Pregunta del usuario:',
          message,
        ].join('\n'),
      },
    ],
  }
}

function extractFunctionCalls(parts = []) {
  return parts
    .filter((part) => part?.functionCall?.name)
    .map((part) => ({
      name: part.functionCall.name,
      args: part.functionCall.args || {},
      id: part.functionCall.id,
    }))
}

function extractTextReply(parts = []) {
  return parts
    .map((part) => part?.text)
    .filter(Boolean)
    .join('\n')
    .trim()
}

// ——— Gemini HTTP ———

function throwIfGeminiFailed(response, payload) {
  if (response.ok) return

  const detail = String(payload?.error?.message || response.statusText || '')
  const quotaHit =
    response.status === 429 ||
    /quota|rate limit|exceeded your current quota/i.test(detail)

  if (quotaHit) {
    const err = new AiUpstreamError('quota_exceeded', 429)
    err.code = 'quota_exceeded'
    throw err
  }

  throw new AiUpstreamError(
    `Gemini error: ${detail}`,
    response.status >= 400 ? response.status : 502,
  )
}

function geminiBody(locale, contents) {
  return {
    system_instruction: { parts: [{ text: buildAiSystemPrompt(locale) }] },
    contents,
    tools: getGeminiToolsPayload(),
    toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
    generationConfig: { temperature: 0.3, maxOutputTokens: 1600 },
  }
}

/**
 * Una vuelta en streaming (`streamGenerateContent?alt=sse`): va entregando el texto con `onText`
 * a medida que llega y devuelve todas las partes de la vuelta (texto y llamadas a herramientas),
 * para repetirlas tal cual en la siguiente vuelta.
 */
async function streamContent({ locale, contents, onText, signal }) {
  const model = geminiModel()
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(env.GEMINI_API_KEY)}`
  let response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(geminiBody(locale, contents)),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new AiUpstreamError(`Gemini network error: ${error.message}`)
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throwIfGeminiFailed(response, payload)
  }

  const parts = []
  let role = 'model'
  const decoder = new TextDecoder()
  let buffer = ''
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true })
    let cut
    while ((cut = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, cut).trim()
      buffer = buffer.slice(cut + 1)
      if (!line.startsWith('data:')) continue
      let event
      try {
        event = JSON.parse(line.slice(5))
      } catch {
        continue
      }
      const content = event?.candidates?.[0]?.content
      if (content?.role) role = content.role
      for (const part of content?.parts || []) {
        parts.push(part)
        if (part.text && !part.thought) onText(part.text)
      }
    }
  }
  return { parts, role, model }
}

async function generateContent({ locale, contents }) {
  const model = geminiModel()
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`

  let response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(geminiBody(locale, contents)),
    })
  } catch (error) {
    throw new AiUpstreamError(`Gemini network error: ${error.message}`)
  }

  const payload = await response.json().catch(() => ({}))
  throwIfGeminiFailed(response, payload)
  return { payload, model }
}

async function runToolCalls(calls, locale, userId) {
  const parts = []
  for (const call of calls) {
    let result
    try {
      result = await executeAiTool(call.name, call.args, { locale, userId })
    } catch (error) {
      result = { error: error?.message || 'Error al ejecutar la herramienta' }
    }

    const functionResponse = {
      name: call.name,
      response: result,
    }
    if (call.id) functionResponse.id = call.id
    parts.push({ functionResponse })
  }
  return parts
}

async function runAgentLoop({ locale, contents, userId }) {
  let model = geminiModel()

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const { payload, model: usedModel } = await generateContent({
      locale,
      contents,
    })
    model = usedModel

    const candidate = payload?.candidates?.[0]?.content
    const parts = candidate?.parts || []
    const calls = extractFunctionCalls(parts)

    if (!calls.length) {
      const reply = extractTextReply(parts)
      if (!reply) throw new AiUpstreamError('Gemini returned an empty reply')
      return { reply: prettifyAssistantReply(reply), model }
    }

    // Replay model turn as-is (keeps thought_signature when present).
    contents.push({
      role: candidate.role || 'model',
      parts,
    })
    contents.push({
      role: 'user',
      parts: await runToolCalls(calls, locale, userId),
    })
  }

  throw new AiUpstreamError('Gemini tool loop exceeded max rounds')
}

// ——— Public API ———

export async function chatWithGemini(rawBody, userId) {
  if (!isAiConfigured()) {
    throw new AiConfigError('GEMINI_API_KEY is not configured')
  }

  const body = chatBodySchema.parse(rawBody)
  const contents = [
    ...buildHistoryContents(body.history),
    buildUserTurn({
      message: body.message,
      uiFilter: body.filter,
      locale: body.locale,
    }),
  ]

  return runAgentLoop({ locale: body.locale, contents, userId })
}

/**
 * Igual que `chatWithGemini`, pero en streaming: `onText(delta)` con cada trozo del texto y
 * `onStatus(texto)` cuando Orka consulta tus datos. Devuelve la respuesta completa ya ordenada.
 */
export async function chatWithGeminiStream(rawBody, userId, { onText, onStatus, signal } = {}) {
  if (!isAiConfigured()) {
    throw new AiConfigError('GEMINI_API_KEY is not configured')
  }
  const body = chatBodySchema.parse(rawBody)
  const contents = [
    ...buildHistoryContents(body.history),
    buildUserTurn({ message: body.message, uiFilter: body.filter, locale: body.locale }),
  ]

  let full = ''
  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const result = await streamContent({
      locale: body.locale,
      contents,
      signal,
      onText: (delta) => {
        full += delta
        onText?.(delta)
      },
    })
    const calls = extractFunctionCalls(result.parts)
    if (!calls.length) {
      if (!full.trim()) throw new AiUpstreamError('Gemini returned an empty reply')
      return { reply: prettifyAssistantReply(full.trim()), model: result.model }
    }
    onStatus?.(statusFor(calls))
    contents.push({ role: result.role, parts: result.parts })
    contents.push({ role: 'user', parts: await runToolCalls(calls, body.locale, userId) })
  }
  throw new AiUpstreamError('Gemini tool loop exceeded max rounds')
}

function statusFor(calls) {
  const names = calls.map((c) => c.name)
  if (names.some((n) => /catalogo/i.test(n))) return 'Revisando tus cuentas…'
  return 'Revisando tus números…'
}

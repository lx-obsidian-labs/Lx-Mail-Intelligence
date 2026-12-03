import type { ChatMessage } from '../types'
import { answerQuestion } from './assistant'
import { insights, threads } from '../data/mockData'

const AI_WORKER_URL = (import.meta.env.VITE_CLOUDFLARE_WORKER_AI_URL || '').replace(/\/$/, '')
const AI_TIMEOUT_MS = 30000
const MAX_HISTORY = 12

export type AiStatus = 'live' | 'local' | 'error'

export interface AiResponse {
  text: string
  threadRefs?: string[]
  status: AiStatus
  model?: string
  error?: string
}

const localReply = (text: string): AiResponse => {
  const local = answerQuestion(text, threads, insights)
  return { text: local.text, threadRefs: local.threadRefs, status: 'local' }
}

export const getAiResponse = async (
  messages: ChatMessage[],
  threadContext?: string,
): Promise<AiResponse> => {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')
  const query = lastUser?.text ?? ''

  if (!AI_WORKER_URL || AI_WORKER_URL.includes('example.workers.dev')) {
    return localReply(query)
  }

  const history = messages
    .filter((m) => m.text.trim())
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, content: m.text }))

  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), AI_TIMEOUT_MS)

  try {
    const response = await fetch(`${AI_WORKER_URL}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ messages: history, threadContext }),
    })

    const data = await response.json().catch(() => ({}))
    if (!response.ok || !data.success) {
      throw new Error(data.error ?? `AI request failed (${response.status})`)
    }

    const text =
      typeof data.response === 'string' ? data.response.trim() : JSON.stringify(data.response)
    if (!text) throw new Error('AI returned an empty response')

    return { text, status: 'live', model: data.model }
  } catch (error) {
    const local = localReply(query)
    const reason = error instanceof Error ? error.message : 'AI unavailable'
    return {
      text: `${local.text}\n\n_Live AI unavailable (${reason}); answered with local intelligence._`,
      threadRefs: local.threadRefs,
      status: 'local',
      error: reason,
    }
  } finally {
    window.clearTimeout(timeout)
  }
}

export const getAiHealth = async (): Promise<{ ok: boolean; model?: string }> => {
  if (!AI_WORKER_URL || AI_WORKER_URL.includes('example.workers.dev')) return { ok: false }
  try {
    const response = await fetch(`${AI_WORKER_URL}/api/ai/health`)
    if (!response.ok) return { ok: false }
    const data = await response.json()
    return { ok: Boolean(data.ok), model: data.model }
  } catch {
    return { ok: false }
  }
}

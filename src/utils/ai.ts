import type { ChatMessage } from '../types'

const AI_WORKER_URL =
  import.meta.env.VITE_CLOUDFLARE_WORKER_AI_URL ||
  'https://lx-ai-chat.example.workers.dev'

export const getAiResponse = async (
  messages: ChatMessage[],
  threadContext?: string,
): Promise<string> => {
  const response = await fetch(`${AI_WORKER_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: messages.map((m) => ({ role: m.role, content: m.text })),
      threadContext,
    }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error ?? `AI request failed (${response.status})`)
  }

  const data = await response.json()
  if (!data.success) {
    throw new Error(data.error ?? 'AI request failed')
  }

  return data.response
}
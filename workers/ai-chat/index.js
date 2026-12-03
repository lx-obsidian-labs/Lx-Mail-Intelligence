/**
 * LX Mail Intelligence — Cloudflare AI Chat Worker
 *
 * Purpose:
 *   Secure proxy between the LX desktop app and Cloudflare Workers AI.
 *   Keeps the AI binding (no API keys) server-side and adds a resilient
 *   model fallback so the client always gets a usable answer.
 *
 * Endpoints:
 *   GET  /api/ai/health  — liveness + active model
 *   POST /api/ai/chat    — chat completion with thread context
 */

const PRIMARY_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const FALLBACK_MODEL = '@cf/meta/llama-3.1-8b-instruct'
const MAX_MESSAGES = 16
const MAX_MESSAGE_CHARS = 6000
const MAX_CONTEXT_CHARS = 8000

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    },
  })

const err = (message, status = 400) => json({ success: false, error: message }, status)

const corsPreflight = () =>
  new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })

const SYSTEM_PROMPT = `You are LX Mail Intelligence, an AI assistant built into a desktop email client.
You help the user understand their inbox, relationships, risks, and opportunities, and you draft concise replies.

Rules:
- Answer using the provided email context. If the context does not contain the answer, say so plainly instead of inventing facts.
- Treat quotations, proposals, pricing, opportunities, renewals, and deals as "sales" topics, even if the word "sales" is not used.
- Treat overdue invoices, legal blocks, and unresolved disputes as "risks".
- Be concise: lead with the answer, then at most a few short supporting points or next steps.
- Reference people, companies, dates, and amounts from the context when relevant.
- Never fabricate email content, senders, or dates.
- Prefer plain text with short lines. Use a simple hyphen list only when it genuinely helps.`

const clamp = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '')

const cleanMessages = (messages) => {
  if (!Array.isArray(messages)) return []
  return messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant' || m.role === 'system'))
    .filter((m) => typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: clamp(m.content.trim(), MAX_MESSAGE_CHARS) }))
}

const extractText = (result) => {
  if (!result) return ''
  if (typeof result === 'string') return result
  if (typeof result.response === 'string') return result.response
  if (typeof result.result?.response === 'string') return result.result.response
  if (typeof result.text === 'string') return result.text
  return ''
}

const runModel = async (env, model, payload) => {
  const result = await env.AI.run(model, payload)
  const text = extractText(result).trim()
  if (!text) throw new Error(`Model ${model} returned an empty response`)
  return text
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname

    if (request.method === 'OPTIONS') return corsPreflight()

    if (path === '/api/ai/health' && request.method === 'GET') {
      return json({ ok: true, service: 'lx-ai-chat', model: env.AI_MODEL || PRIMARY_MODEL })
    }

    if (path === '/api/ai/chat' && request.method === 'POST') {
      let body
      try {
        body = await request.json()
      } catch {
        return err('Invalid JSON body', 400)
      }

      const messages = cleanMessages(body.messages)
      if (messages.length === 0) return err('messages array is required', 400)

      const threadContext = clamp((body.threadContext || '').trim(), MAX_CONTEXT_CHARS)
      const systemMessage = threadContext
        ? `${SYSTEM_PROMPT}\n\nCurrent email context (use this to answer):\n${threadContext}`
        : `${SYSTEM_PROMPT}\n\nNo email context was supplied. If asked about specific emails, say you have no context.`
      const aiMessages = [{ role: 'system', content: systemMessage }, ...messages]

      const payload = {
        messages: aiMessages,
        max_tokens: 900,
        temperature: 0.5,
      }

      const primary = env.AI_MODEL || PRIMARY_MODEL
      try {
        const text = await runModel(env, primary, payload)
        return json({ success: true, model: primary, response: text })
      } catch (primaryError) {
        if (primary === FALLBACK_MODEL) {
          return err(primaryError.message ?? 'AI chat failed', 502)
        }
        try {
          const text = await runModel(env, FALLBACK_MODEL, payload)
          return json({ success: true, model: FALLBACK_MODEL, response: text, fallback: true })
        } catch (fallbackError) {
          return err(
            `AI unavailable: ${primaryError.message || primaryError}; ${fallbackError.message || fallbackError}`,
            502,
          )
        }
      }
    }

    return json({ error: 'Not found' }, 404)
  },
}

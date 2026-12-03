/**
 * LX Mail Intelligence — Cloudflare AI Chat Worker
 *
 * Purpose:
 *   Acts as a secure proxy between the LX desktop app and Cloudflare Workers AI.
 *   Uses the NVIDIA Nemotron 3 120B model for AI-powered email intelligence.
 *   No API keys are exposed to the client — the Worker holds the AI binding.
 *
 * Endpoints:
 *   POST /api/ai/chat    — Get AI response for a chat message
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  })

const err = (message, status = 400) =>
  json({ success: false, error: message }, status)

const corsPreflight = () =>
  new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })

// ---------------------------------------------------------------------------
// System prompt — defines the AI's role and context
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are LX Mail Intelligence, an AI assistant for a desktop email client.
You help users manage their inbox, understand email threads, identify risks and opportunities, and draft replies.

You have access to the user's email context (threads, insights, contacts) but you should:
- Be concise and helpful
- Reference specific threads, people, and insights when relevant
- Never make up email content or facts
- Suggest concrete next steps (reply, archive, follow up, escalate)
- Maintain a professional, friendly tone

If the user asks about something you don't have context for, be honest about the limitation.`

// ---------------------------------------------------------------------------
// Request handler
// ---------------------------------------------------------------------------

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return corsPreflight()
    }

    // POST /api/ai/chat
    if (path === '/api/ai/chat' && request.method === 'POST') {
      try {
        const { messages, threadContext } = await request.json()

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
          return err('messages array is required', 400)
        }

        // Build the messages array for Workers AI
        const aiMessages = [
          { role: 'system', content: SYSTEM_PROMPT },
        ]

        // Add thread context if provided
        if (threadContext) {
          aiMessages.push({
            role: 'system',
            content: `Current email context:\n${threadContext}`,
          })
        }

        // Add user messages
        for (const msg of messages) {
          if (msg.role && msg.content) {
            aiMessages.push({ role: msg.role, content: msg.content })
          }
        }

        // Call Workers AI with NVIDIA Nemotron 3 120B
        const response = await env.AI.run('@cf/nvidia/nemotron-3-120b-a12b', {
          messages: aiMessages,
          max_tokens: 1000,
          temperature: 0.7,
        })

        return json({
          success: true,
          response: response.response || response,
        })
      } catch (error) {
        return err(error.message ?? 'AI chat failed', 502)
      }
    }

    return json({ error: 'Not found' }, 404)
  },
}
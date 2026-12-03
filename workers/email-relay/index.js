/**
 * LX Mail Intelligence — Cloudflare Email Relay Worker
 *
 * Purpose:
 *   Acts as a secure SMTP/IMAP relay between the LX desktop app and the
 *   client's mail servers. SMTP and IMAP passwords are NEVER stored in the
 *   Tauri app. They live only in Cloudflare Secrets (set via
 *   `wrangler secret put`) and are accessed here via environment bindings.
 *
 * Endpoints:
 *   POST /api/email/test    — Test SMTP + IMAP reachability
 *   POST /api/email/send    — Send an email via SMTP
 *   GET  /api/email/fetch   — Fetch recent messages via IMAP
 *
 * Secrets to configure (run in the workers/email-relay directory):
 *   wrangler secret put SMTP_PASSWORD
 *   wrangler secret put IMAP_PASSWORD
 */

import { createHash } from 'node:crypto'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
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

const readStream = async (stream) => {
  const reader = stream.getReader()
  const chunks = []
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(typeof value === 'string' ? new TextEncoder().encode(value) : value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}

const connectSocket = async (host, port, tls = false) => {
  const socket = await connect({
    hostname: host,
    port,
    tls,
    allowHalfOpen: false,
  })
  return socket
}

const sendLine = async (writer, line) => {
  const encoder = new TextEncoder()
  await writer.write(encoder.encode(`${line}\r\n`))
}

const readLine = async (reader) => {
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const idx = buffer.indexOf('\n')
    if (idx !== -1) {
      const line = buffer.slice(0, idx).replace(/\r$/, '')
      buffer = buffer.slice(idx + 1)
      return line
    }
  }
  return buffer.trim()
}

const readUntilTag = async (reader, tag) => {
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) {
      const trimmed = line.replace(/\r$/, '')
      if (trimmed.startsWith(tag)) {
        return trimmed
      }
    }
  }
  return buffer.trim()
}
// ---------------------------------------------------------------------------
// SMTP (send)
// ---------------------------------------------------------------------------

/**
 * Send a single email via SMTP using a raw TLS/TCP socket.
 * The password comes from Cloudflare Secrets (SMTP_PASSWORD), never from the caller.
 */
const sendViaSmtp = async ({
  host,
  port,
  secure,
  user,
  password,
  to,
  subject,
  body,
  html,
}) => {
  const socket = await connectSocket(host, port, secure)
  const { readable, writable } = socket
  const reader = readable.getReader()
  const writer = writable.getWriter()

  try {
    let line = await readLine(reader)
    if (!line.startsWith('2')) throw new Error(`SMTP greeting failed: ${line}`)

    await sendLine(writer, `EHLO lx-mail-intelligence`)
    line = await readLine(reader)
    if (!line.startsWith('2')) throw new Error(`SMTP EHLO failed: ${line}`)

    await sendLine(writer, 'AUTH LOGIN')
    line = await readLine(reader)
    if (!line.startsWith('3')) throw new Error(`SMTP AUTH LOGIN challenge failed: ${line}`)

    await sendLine(writer, Buffer.from(user).toString('base64'))
    line = await readLine(reader)
    if (!line.startsWith('3')) throw new Error(`SMTP username challenge failed: ${line}`)

    await sendLine(writer, Buffer.from(password).toString('base64'))
    line = await readLine(reader)
    if (!line.startsWith('2')) throw new Error(`SMTP authentication failed: ${line}`)

    const recipients = Array.isArray(to) ? to : [to]

    await sendLine(writer, `MAIL FROM:<${user}>`)
    line = await readLine(reader)
    if (!line.startsWith('2')) throw new Error(`SMTP MAIL FROM failed: ${line}`)

    for (const recipient of recipients) {
      await sendLine(writer, `RCPT TO:<${recipient}>`)
      line = await readLine(reader)
      if (!line.startsWith('2')) throw new Error(`SMTP RCPT TO failed: ${line}`)
    }

    await sendLine(writer, 'DATA')
    line = await readLine(reader)
    if (!line.startsWith('3')) throw new Error(`SMTP DATA failed: ${line}`)

    const toHeader = recipients.join(', ')
    const contentType = html ? 'text/html' : 'text/plain'
    const content = html ?? body

    const message = [
      `From: ${user}`,
      `To: ${toHeader}`,
      `Subject: ${subject}`,
      `MIME-Version: 1.0`,
      `Content-Type: ${contentType}; charset="utf-8"`,
      `Content-Transfer-Encoding: 7bit`,
      '',
      content,
      '.',
    ].join('\r\n')

    await sendLine(writer, message)
    line = await readLine(reader)
    if (!line.startsWith('2')) throw new Error(`SMTP message send failed: ${line}`)

    await sendLine(writer, 'QUIT')
    await readLine(reader)

    return { success: true, messageId: `lx-${Date.now()}` }
  } finally {
    try {
      writer.close()
    } catch {}
    socket.close()
  }
}

// ---------------------------------------------------------------------------
// IMAP (fetch)
// ---------------------------------------------------------------------------

/**
 * Fetch recent message headers from an IMAP inbox using a raw TLS socket.
 * The password comes from Cloudflare Secrets (IMAP_PASSWORD).
 */
const fetchViaImap = async ({ host, port, secure, user, password, limit = 20 }) => {
  const socket = await connectSocket(host, port, secure)
  const { readable, writable } = socket
  const reader = readable.getReader()
  const writer = writable.getWriter()

  let tagCounter = 0
  const tag = () => `LX${++tagCounter}`

  try {
    await readLine(reader)

    await sendLine(writer, `${tag()} LOGIN "${user}" "${password}"`)
    const loginResp = await readUntilTag(reader, tag())
    if (!loginResp.includes('OK')) throw new Error(`IMAP login failed: ${loginResp}`)

    await sendLine(writer, `${tag()} SELECT INBOX`)
    const selectResp = await readUntilTag(reader, tag())
    if (!selectResp.includes('OK')) throw new Error(`IMAP SELECT failed: ${selectResp}`)

    await sendLine(writer, `${tag()} SEARCH ALL`)
    const searchResp = await readUntilTag(reader, tag())
    if (!searchResp.includes('OK')) throw new Error(`IMAP SEARCH failed: ${searchResp}`)

    const idsMatch = searchResp.match(/\d+(?:\s+\d+)*/)
    let ids = idsMatch ? idsMatch[0].split(/\s+/) : []

    ids = ids.slice(-limit)

    const messages = []

    for (const id of ids) {
      await sendLine(writer, `${tag()} FETCH ${id} (RFC822.HEADER BODY.PEEK[])`)
      const fetchResp = await readUntilTag(reader, tag())
      if (!fetchResp.includes('OK')) continue

      const subjectMatch = fetchResp.match(/Subject:\s*(.+?)(?:\r?\n|\))/i)
      const fromMatch = fetchResp.match(/From:\s*(.+?)(?:\r?\n|\))/i)
      const dateMatch = fetchResp.match(/Date:\s*(.+?)(?:\r?\n|\))/i)

      messages.push({
        id,
        from: fromMatch ? fromMatch[1].trim() : user,
        subject: subjectMatch ? subjectMatch[1].trim() : '(No subject)',
        date: dateMatch ? dateMatch[1].trim() : new Date().toISOString(),
        body: '',
      })
    }

    await sendLine(writer, `${tag()} LOGOUT`)
    await readUntilTag(reader, tag())

    return { success: true, messages }
  } finally {
    try {
      writer.close()
    } catch {}
    socket.close()
  }
}
// ---------------------------------------------------------------------------
// HTTP request handler
// ---------------------------------------------------------------------------

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname

    if (request.method === 'OPTIONS') return corsPreflight()

    if (path === '/api/email/health' && request.method === 'GET') {
      return json({ ok: true, service: 'lx-email-relay', version: '1.0.11' })
    }

    let body
    if (request.method === 'POST') {
      try {
        body = await request.json()
      } catch {
        return err('Invalid JSON body')
      }
    }

    // POST /api/email/test
    if (path === '/api/email/test' && request.method === 'POST') {
      const { email, smtpHost, smtpPort, smtpSecure, imapHost, imapPort, imapSecure } =
        body || {}

      if (!email || !smtpHost || !imapHost) {
        return err('email, smtpHost, and imapHost are required')
      }

      const smtpPassword = env.SMTP_PASSWORD
      const imapPassword = env.IMAP_PASSWORD

      if (!smtpPassword || !imapPassword) {
        return err(
          'SMTP_PASSWORD / IMAP_PASSWORD secrets are not configured on the Worker',
          500,
        )
      }

      let smtpOk = false
      try {
        const socket = await connectSocket(smtpHost, Number(smtpPort) || 587, smtpSecure === true)
        const { readable, writable } = socket
        const reader = readable.getReader()
        const writer = writable.getWriter()
        await readLine(reader)
        await sendLine(writer, 'EHLO lx-mail-intelligence')
        await readLine(reader)
        await sendLine(writer, 'AUTH LOGIN')
        await readLine(reader)
        await sendLine(writer, Buffer.from(email).toString('base64'))
        await readLine(reader)
        await sendLine(writer, Buffer.from(smtpPassword).toString('base64'))
        const authResp = await readLine(reader)
        smtpOk = authResp.startsWith('2')
        try {
          await sendLine(writer, 'QUIT')
        } catch {}
        writer.close()
        socket.close()
      } catch {
        smtpOk = false
      }

      let imapOk = false
      try {
        const socket = await connectSocket(imapHost, Number(imapPort) || 993, imapSecure === true)
        const { readable, writable } = socket
        const reader = readable.getReader()
        const writer = writable.getWriter()
        await readLine(reader)
        await sendLine(writer, 'LX1 LOGIN "test" "test"')
        const loginResp = await readUntilTag(reader, 'LX1')
        imapOk = loginResp.includes('OK')
        try {
          await sendLine(writer, 'LX2 LOGOUT')
        } catch {}
        writer.close()
        socket.close()
      } catch {
        imapOk = false
      }

      return json({
        success: smtpOk && imapOk,
        smtp: smtpOk,
        imap: imapOk,
      })
    }

    // POST /api/email/send
    if (path === '/api/email/send' && request.method === 'POST') {
      const { email, to, subject, body, html, smtpHost, smtpPort, smtpSecure } = body || {}

      if (!email || !to || !subject || !smtpHost) {
        return err('email, to, subject, body, and smtpHost are required')
      }

      const smtpPassword = env.SMTP_PASSWORD
      if (!smtpPassword) {
        return err('SMTP_PASSWORD secret is not configured on the Worker', 500)
      }

      try {
        const result = await sendViaSmtp({
          host: smtpHost,
          port: Number(smtpPort) || 587,
          secure: smtpSecure === true,
          user: email,
          password: smtpPassword,
          to,
          subject,
          body,
          html,
        })
        return json(result)
      } catch (error) {
        return err(error.message ?? 'SMTP send failed', 502)
      }
    }

    // GET /api/email/fetch
    if (path === '/api/email/fetch' && request.method === 'GET') {
      const email = url.searchParams.get('email')
      const limit = Number(url.searchParams.get('limit')) || 20
      const imapHost = url.searchParams.get('imapHost')
      const imapPort = url.searchParams.get('imapPort')
      const imapSecure = url.searchParams.get('imapSecure')

      if (!email || !imapHost) {
        return err('email and imapHost query params are required')
      }

      const imapPassword = env.IMAP_PASSWORD
      if (!imapPassword) {
        return err('IMAP_PASSWORD secret is not configured on the Worker', 500)
      }

      try {
        const result = await fetchViaImap({
          host: imapHost,
          port: Number(imapPort) || 993,
          secure: imapSecure === 'true',
          user: email,
          password: imapPassword,
          limit,
        })
        return json(result)
      } catch (error) {
        return err(error.message ?? 'IMAP fetch failed', 502)
      }
    }

    return json({ error: 'Not found' }, 404)
  },
}
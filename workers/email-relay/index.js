/**
 * LX Mail Intelligence — Cloudflare Email Relay Worker
 *
 * Secure SMTP/IMAP relay between the LX desktop app and a client's mail
 * servers. Credentials can be supplied per request over HTTPS (used for that
 * session only and never logged or stored) or fall back to Worker secrets:
 *
 *   wrangler secret put SMTP_PASSWORD
 *   wrangler secret put IMAP_PASSWORD
 *
 * Endpoints:
 *   GET  /api/email/health  — Worker + protocol health
 *   POST /api/email/test    — Test SMTP + IMAP authentication
 *   POST /api/email/send    — Send an email via SMTP
 *   POST /api/email/fetch   — Fetch recent message headers via IMAP
 *   GET  /api/email/fetch   — Same, using Worker secrets for the password
 */

import { connect } from 'cloudflare:sockets'
import { parseMimeMessage } from './mime.js'

const encoder = new TextEncoder()
const decoder = new TextDecoder()
const MODEL_VERSION = '1.2.0'
const IO_TIMEOUT_MS = 15000

const withTimeout = (promise, ms, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) => {
      const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
      promise.then(() => clearTimeout(timer), () => clearTimeout(timer))
    }),
  ])

// ---------------------------------------------------------------------------
// HTTP helpers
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

// ---------------------------------------------------------------------------
// Socket helpers (cloudflare:sockets)
// ---------------------------------------------------------------------------

class SocketReader {
  constructor(stream) { this.reader = stream.getReader(); this.buffer = new Uint8Array(0); this.done = false }
  async fill() {
    if (this.done) return false
    const result = await withTimeout(this.reader.read(), IO_TIMEOUT_MS, 'socket read')
    if (result.done) { this.done = true; return false }
    const next = new Uint8Array(this.buffer.length + result.value.length)
    next.set(this.buffer); next.set(result.value, this.buffer.length); this.buffer = next
    return true
  }
  async line() {
    while (true) {
      const index = this.buffer.indexOf(10)
      if (index >= 0) {
        let bytes = this.buffer.slice(0, index); this.buffer = this.buffer.slice(index + 1)
        if (bytes.length && bytes[bytes.length - 1] === 13) bytes = bytes.slice(0, -1)
        return decoder.decode(bytes)
      }
      if (!(await this.fill())) {
        if (!this.buffer.length) return ''
        const tail = decoder.decode(this.buffer); this.buffer = new Uint8Array(0); return tail
      }
    }
  }
  async exact(length) {
    if (!Number.isSafeInteger(length) || length < 0 || length > 25 * 1024 * 1024) throw new Error('IMAP literal exceeds the 25 MB limit')
    while (this.buffer.length < length) if (!(await this.fill())) throw new Error('Unexpected end of stream inside IMAP literal')
    const bytes = this.buffer.slice(0, length); this.buffer = this.buffer.slice(length)
    let binary = ''
    for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)))
    return binary
  }
  async smtpReply() {
    const lines = []
    while (true) { const line = await this.line(); if (line === '' && this.done) break; lines.push(line); if (line.length < 4 || line[3] !== '-') break }
    return lines.join('\n')
  }
  release() { try { this.reader.releaseLock() } catch {} }
}
const openSocket = async (host, port, secure) => {
  const options = secure
    ? { secureTransport: 'on' }
    : { secureTransport: 'starttls', allowHalfOpen: false }
  const socket = connect({ hostname: host, port }, options)
  await withTimeout(socket.opened, IO_TIMEOUT_MS, `connect to ${host}:${port}`)
  return { socket, reader: new SocketReader(socket.readable), writer: socket.writable.getWriter() }
}

const upgradeToTls = async (conn) => {
  // The plain socket still holds the reader/writer locks; Cloudflare requires
  // those to be released before the STARTTLS upgrade can take over the stream.
  conn.reader.release()
  try {
    conn.writer.releaseLock()
  } catch {}
  const socket = conn.socket.startTls()
  await withTimeout(socket.opened, IO_TIMEOUT_MS, 'TLS upgrade')
  return { socket, reader: new SocketReader(socket.readable), writer: socket.writable.getWriter() }
}

const replyCode = (reply) => {
  const match = String(reply).match(/^(\d{3})/m)
  return match ? Number(match[1]) : 0
}

const quoteImap = (value) => `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`

const b64 = (value) => {
  const bytes = encoder.encode(String(value))
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

const decodeB64Text = (value) => {
  const binary = atob(value)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

const decodeMimeWords = (value) =>
  String(value).replace(/=\?utf-8\?([bBqQ])\?([^?]*)\?=/g, (_match, encoding, data) => {
    try {
      if (encoding.toUpperCase() === 'B') return decodeB64Text(data)
      const escaped = data.replace(/_/g, '%20').replace(/=([0-9A-Fa-f]{2})/g, '%$1')
      return decodeURIComponent(escaped)
    } catch {
      return data
    }
  })

const encodeHeader = (value) => {
  const text = String(value ?? '')
  return /[^\x00-\x7F]/.test(text) ? `=?UTF-8?B?${b64(text)}?=` : text
}

const extractHeader = (raw, name) => {
  const headerName = String(name).replace(/[^A-Za-z0-9-]/g, '')
  const pattern = new RegExp('^' + headerName + ':\\s*([^\\n]*(?:\\n[ \\t][^\\n]*)*)', 'im')
  const match = String(raw).match(pattern)
  if (!match) return ''
  return match[1].replace(/\r/g, '').replace(/\n[ \t]+/g, ' ').trim()
}

// ---------------------------------------------------------------------------
// SMTP
// ---------------------------------------------------------------------------

const openSmtpSession = async ({ host, port, secure, user, password }) => {
  let conn = await openSocket(host, port, secure)

  const command = async (text) => {
    await conn.writer.write(encoder.encode(`${text}\r\n`))
    return conn.reader.smtpReply()
  }

  const greeting = await conn.reader.smtpReply()
  if (replyCode(greeting) !== 220) {
    throw new Error(`SMTP greeting failed: ${greeting}`)
  }

  let ehlo = await command('EHLO lx-mail-intelligence')
  if (replyCode(ehlo) < 200 || replyCode(ehlo) >= 300) {
    throw new Error(`SMTP EHLO failed: ${ehlo}`)
  }

  if (!secure && !/STARTTLS/i.test(ehlo)) {
    throw new Error('SMTP server does not advertise STARTTLS; refusing to send credentials over plaintext')
  }
  if (!secure && /STARTTLS/i.test(ehlo)) {
    const start = await command('STARTTLS')
    if (replyCode(start) !== 220) throw new Error(`SMTP STARTTLS failed: ${start}`)
    conn = await upgradeToTls(conn)
    ehlo = await command('EHLO lx-mail-intelligence')
    if (replyCode(ehlo) < 200 || replyCode(ehlo) >= 300) {
      throw new Error(`SMTP EHLO after STARTTLS failed: ${ehlo}`)
    }
  }

  const auth = await command('AUTH LOGIN')
  if (replyCode(auth) === 334) {
    const username = await command(b64(user))
    if (replyCode(username) !== 334) throw new Error(`SMTP username rejected: ${username}`)
    const passwordReply = await command(b64(password))
    if (replyCode(passwordReply) !== 235 && replyCode(passwordReply) !== 503) {
      throw new Error(`SMTP authentication failed: ${passwordReply}`)
    }
  } else if (replyCode(auth) === 504 || /not implemented/i.test(auth)) {
    const plain = await command(`AUTH PLAIN ${b64(`\0${user}\0${password}`)}`)
    if (replyCode(plain) !== 235 && replyCode(plain) !== 503) {
      throw new Error(`SMTP authentication failed: ${plain}`)
    }
  } else {
    throw new Error(`SMTP AUTH LOGIN failed: ${auth}`)
  }

  return {
    command,
    quit: async () => {
      try {
        await command('QUIT')
      } catch {}
    },
  }
}

const dotStuff = (message) =>
  message
    .replace(/\r?\n/g, '\r\n')
    .split('\r\n')
    .map((line) => (line.startsWith('.') ? `.${line}` : line))
    .join('\r\n')

const buildMessage = ({ from, recipients, subject, body, html }) => {
  const content = html ?? body ?? ''
  const headers = [
    `From: ${from}`,
    `To: ${recipients.join(', ')}`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@lx-mail-intelligence>`,
    'MIME-Version: 1.0',
    `Content-Type: ${html ? 'text/html' : 'text/plain'}; charset="utf-8"`,
    'Content-Transfer-Encoding: 8bit',
  ]
  return `${headers.join('\r\n')}\r\n\r\n${content}`
}

const sendViaSmtp = async ({ host, port, secure, user, fromEmail, password, to, subject, body, html }) => {
  const recipients = Array.isArray(to) ? to : [to]
  const session = await openSmtpSession({ host, port, secure, user, password })

  try {
    const { command } = session

    let reply = await command(`MAIL FROM:<${fromEmail || user}>`)
    if (replyCode(reply) < 200 || replyCode(reply) >= 300) {
      throw new Error(`SMTP MAIL FROM failed: ${reply}`)
    }

    for (const recipient of recipients) {
      reply = await command(`RCPT TO:<${recipient}>`)
      if (replyCode(reply) < 200 || replyCode(reply) >= 300) {
        throw new Error(`SMTP RCPT TO failed for ${recipient}: ${reply}`)
      }
    }

    reply = await command('DATA')
    if (replyCode(reply) !== 354) throw new Error(`SMTP DATA failed: ${reply}`)

    const message = buildMessage({ from: fromEmail || user, recipients, subject, body, html })
    reply = await session.command(`${dotStuff(message)}\r\n.`)
    if (replyCode(reply) !== 250) throw new Error(`SMTP message send failed: ${reply}`)

    return { success: true, messageId: `lx-${Date.now()}` }
  } finally {
    await session.quit()
  }
}

// ---------------------------------------------------------------------------
// IMAP
// ---------------------------------------------------------------------------

const openImapSession = async ({ host, port, secure, user, password }) => {
  let conn = await openSocket(host, port, secure)
  await conn.reader.line() // greeting

  let tagCounter = 0
  const command = async (text) => {
    const tag = 'LX' + (++tagCounter)
    await conn.writer.write(encoder.encode(tag + ' ' + text + '\r\n'))
    let response = ''
    while (true) {
      const line = await conn.reader.line()
      if (line === '' && conn.reader.done) break
      response += line + '\n'
      const literal = line.match(/\{(\d+)\+?\}$/)
      if (literal) {
        const payload = await conn.reader.exact(Number(literal[1]))
        response += '\u0002LX_LITERAL_START\u0002' + payload + '\u0002LX_LITERAL_END\u0002'
        continue
      }
      if (line.startsWith(tag + ' ') || line === tag) break
    }
    return response
  }

  if (!secure) {
    const capability = await command('CAPABILITY')
    if (!/STARTTLS/i.test(capability)) {
      throw new Error('IMAP server does not advertise STARTTLS; refusing to send credentials over plaintext')
    }
    if (/STARTTLS/i.test(capability)) {
      const start = await command('STARTTLS')
      if (!/\sOK\b/i.test(start)) throw new Error(`IMAP STARTTLS failed: ${start}`)
      conn = await upgradeToTls(conn)
    }
  }

  const login = await command(`LOGIN ${quoteImap(user)} ${quoteImap(password)}`)
  if (!/\sOK\b/i.test(login)) throw new Error(`IMAP login failed: ${login}`)

  return {
    command,
    logout: async () => {
      try {
        await command('LOGOUT')
      } catch {}
    },
  }
}

const fetchViaImap = async ({ host, port, secure, user, password, limit }) => {
  const session = await openImapSession({ host, port, secure, user, password })
  try {
    const select = await session.command('SELECT INBOX')
    if (!/\\sOK\\b/i.test(select)) throw new Error('IMAP SELECT failed')
    const uidValidity = Number(select.match(/UIDVALIDITY\\s+(\\d+)/i)?.[1] || 0)
    const search = await session.command('UID SEARCH ALL')
    const searchLine = search.split('\n').find((line) => /^\\* SEARCH/i.test(line)) || ''
    const ids = searchLine.replace(/^\\* SEARCH/i, '').trim().split(/\\s+/).filter((value) => /^\\d+$/.test(value))
      .slice(-Math.min(Math.max(Number(limit) || 20, 1), 50))
    const messages = []
    for (const uid of ids) {
      const fetched = await session.command('UID FETCH ' + uid + ' (UID FLAGS INTERNALDATE BODY.PEEK[])')
      const literalMatch = fetched.match(/\\u0002LX_LITERAL_START\\u0002([\\s\\S]*?)\\u0002LX_LITERAL_END\\u0002/)
      if (!literalMatch) { messages.push({ id: uid, uid, uidValidity, body: '', parseError: 'Server returned no message literal' }); continue }
      const parsed = parseMimeMessage(literalMatch[1])
      const flags = fetched.match(/\\bFLAGS\\s+\\(([^)]*)\\)/i)?.[1]?.split(/\\s+/).filter(Boolean) || []
      messages.push({
        id: (uidValidity || 'inbox') + ':' + uid, uid, uidValidity,
        from: parsed.headers.from, to: parsed.headers.to, cc: parsed.headers.cc, replyTo: parsed.headers.replyTo,
        subject: parsed.headers.subject, date: parsed.headers.date || new Date().toISOString(),
        messageId: parsed.headers.messageId, inReplyTo: parsed.headers.inReplyTo, references: parsed.headers.references,
        flags, body: parsed.body, html: parsed.html,
        attachments: parsed.attachments.map(({ filename, contentType, size, contentId, inline }) => ({ filename, contentType, size, contentId, inline })),
        attachmentData: parsed.attachments,
      })
    }
    return { success: true, uidValidity, messages }
  } finally { await session.logout() }
}
// HTTP handler
// ---------------------------------------------------------------------------

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname

    if (request.method === 'OPTIONS') return corsPreflight()

    if (path === '/api/email/health' && request.method === 'GET') {
      return json({
        ok: true,
        service: 'lx-email-relay',
        version: MODEL_VERSION,
        smtpSecret: Boolean(env.SMTP_PASSWORD),
        imapSecret: Boolean(env.IMAP_PASSWORD),
      })
    }

    let body = {}
    if (request.method === 'POST') {
      try {
        body = await request.json()
      } catch {
        return err('Invalid JSON body')
      }
    }

    if (path === '/api/email/diag' && request.method === 'POST') {
      const { host, port, secure } = body || {}
      if (!host) return err('host is required')
      const started = Date.now()
      try {
        const conn = await openSocket(host, Number(port) || 587, secure === true)
        const greeting = await conn.reader.line()
        try {
          conn.writer.releaseLock()
        } catch {}
        try {
          conn.socket.close()
        } catch {}
        return json({
          success: true,
          host,
          port: Number(port) || 587,
          secure: secure === true,
          greeting,
          elapsedMs: Date.now() - started,
        })
      } catch (error) {
        return err(`${error.message ?? error} (after ${Date.now() - started}ms)`, 502)
      }
    }

    if (path === '/api/email/test' && request.method === 'POST') {
      const { email, smtpUser, imapUser, smtpHost, smtpPort, smtpSecure, imapHost, imapPort, imapSecure } = body || {}
      const smtpPassword = body?.smtpPassword || env.SMTP_PASSWORD
      const imapPassword = body?.imapPassword || env.IMAP_PASSWORD

      if (!email || !smtpHost || !imapHost) {
        return err('email, smtpHost, and imapHost are required')
      }
      if (!smtpPassword || !imapPassword) {
        return err('Mailbox password is required (or configure SMTP_PASSWORD / IMAP_PASSWORD secrets)')
      }

      const smtpCheck = (async () => {
        try {
          const session = await openSmtpSession({
            host: smtpHost,
            port: Number(smtpPort) || 587,
            secure: smtpSecure === true,
            user: smtpUser || email,
            password: smtpPassword,
          })
          await session.quit()
          return { ok: true, error: null }
        } catch (error) {
          return { ok: false, error: error.message ?? String(error) }
        }
      })()

      const imapCheck = (async () => {
        try {
          const session = await openImapSession({
            host: imapHost,
            port: Number(imapPort) || 993,
            secure: imapSecure === true,
            user: imapUser || email,
            password: imapPassword,
          })
          await session.logout()
          return { ok: true, error: null }
        } catch (error) {
          return { ok: false, error: error.message ?? String(error) }
        }
      })()

      const [smtpResult, imapResult] = await Promise.all([smtpCheck, imapCheck])
      return json({
        success: smtpResult.ok && imapResult.ok,
        smtp: smtpResult.ok,
        imap: imapResult.ok,
        smtpError: smtpResult.error,
        imapError: imapResult.error,
      })
    }

    if (path === '/api/email/send' && request.method === 'POST') {
      const { email, smtpUser, to, subject, body: messageBody, html, smtpHost, smtpPort, smtpSecure } = body || {}
      const smtpPassword = body?.smtpPassword || env.SMTP_PASSWORD

      if (!email || !to || !smtpHost) {
        return err('email, to, and smtpHost are required')
      }
      const recipients = Array.isArray(to) ? to : [to]
      if (recipients.length > 50 || recipients.some((address) => typeof address !== 'string' || !/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(address))) {
        return err('Recipients must be valid email addresses (maximum 50)')
      }
      if (typeof subject !== 'string' || /[\r\n]/.test(subject)) return err('Invalid subject header')
      if (String(messageBody ?? '').length > 1000000 || String(html ?? '').length > 1000000) return err('Message exceeds the 1 MB limit')
      if (!smtpPassword) {
        return err('Mailbox password is required (or configure SMTP_PASSWORD secret)')
      }

      try {
        const result = await sendViaSmtp({
          host: smtpHost,
          port: Number(smtpPort) || 587,
          secure: smtpSecure === true,
          user: smtpUser || email,
          fromEmail: email,
          password: smtpPassword,
          to,
          subject: subject ?? '(No subject)',
          body: messageBody ?? '',
          html,
        })
        return json(result)
      } catch (error) {
        return err(error.message ?? 'SMTP send failed', 502)
      }
    }

    if (path === '/api/email/fetch' && request.method === 'POST') {
      const source = body
      const email = source.email
      const imapHost = source.imapHost ?? source.imap_host
      const imapPort = source.imapPort ?? source.imap_port
      const imapSecure = source.imapSecure ?? source.imap_secure
      const limit = Number(source.limit) || 20
      const imapPassword = source.imapPassword || env.IMAP_PASSWORD
      const imapUser = source.imapUser || email

      if (!email || !imapHost) {
        return err('email and imapHost are required')
      }
      if (!imapPassword) {
        return err('Mailbox password is required (or configure IMAP_PASSWORD secret)')
      }

      try {
        const result = await fetchViaImap({
          host: imapHost,
          port: Number(imapPort) || 993,
          secure: imapSecure === true || imapSecure === 'true',
          user: imapUser,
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

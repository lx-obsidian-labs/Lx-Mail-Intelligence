const utf8 = new TextDecoder('utf-8', { fatal: false })
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
const MAX_ATTACHMENTS = 20

function bytesFromBinary(value) {
  const bytes = new Uint8Array(value.length)
  for (let i = 0; i < value.length; i++) bytes[i] = value.charCodeAt(i) & 255
  return bytes
}

function decodeTransfer(value, encoding) {
  const mode = String(encoding || '').trim().toLowerCase()
  if (mode === 'base64') {
    const compact = value.replace(/[^A-Za-z0-9+/=_-]/g, '').replace(/-/g, '+').replace(/_/g, '/')
    try {
      const binary = atob(compact)
      return bytesFromBinary(binary)
    } catch {
      return bytesFromBinary(value)
    }
  }
  if (mode === 'quoted-printable') {
    const input = value.replace(/=\r?\n/g, '').replace(/=([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    return bytesFromBinary(input)
  }
  return bytesFromBinary(value)
}

function decodeBytes(bytes, charset) {
  try {
    return new TextDecoder(charset || 'utf-8', { fatal: false }).decode(bytes)
  } catch {
    return utf8.decode(bytes)
  }
}

function splitHeaderBody(raw) {
  const match = raw.match(/\r?\n\r?\n/)
  if (!match || match.index === undefined) return { headerText: raw, bodyText: '' }
  return {
    headerText: raw.slice(0, match.index),
    bodyText: raw.slice(match.index + match[0].length),
  }
}

function parseHeaders(raw) {
  const unfolded = raw.replace(/\r?\n[ \t]+/g, ' ')
  const headers = {}
  for (const line of unfolded.split(/\r?\n/)) {
    const index = line.indexOf(':')
    if (index <= 0) continue
    const name = line.slice(0, index).trim().toLowerCase()
    const value = line.slice(index + 1).trim()
    headers[name] = headers[name] ? `${headers[name]}, ${value}` : value
  }
  return headers
}

function sanitizeFilename(value) {
  const cleaned = String(value || '').replace(/[\\u0000-\\u001f\\u007f]/g, '').replace(/[\\\\/]/g, '_').replace(/^\\.+/, '').trim().slice(0, 180)
  return cleaned || 'attachment'
}

function decodeExtendedParameter(value) {
  const match = String(value || '').match(/^([^']*)'[^']*'(.*)$/)
  if (!match) return decodeEncodedWords(value)
  try { return decodeURIComponent(match[2]) } catch { return decodeEncodedWords(match[2]) }
}

function resolveFilename(disposition, type) {
  const params = { ...type.parameters, ...disposition.parameters }
  if (params['filename*']) return sanitizeFilename(decodeExtendedParameter(params['filename*']))
  if (params.filename) return sanitizeFilename(decodeEncodedWords(params.filename))
  if (params.name) return sanitizeFilename(decodeEncodedWords(params.name))
  return ''
}

function parseParameters(value) {
  const result = { value: '', parameters: {} }
  const parts = String(value || '').split(';')
  result.value = (parts.shift() || '').trim().toLowerCase()
  for (const part of parts) {
    const index = part.indexOf('=')
    if (index < 0) continue
    const key = part.slice(0, index).trim().toLowerCase()
    const parameter = part.slice(index + 1).trim().replace(/^"(.*)"$/, '$1')
    result.parameters[key] = parameter
  }
  return result
}

function splitMultipart(body, boundary) {
  if (!boundary) return []
  const marker = `--${boundary}`
  const lines = body.split(/\r?\n/)
  const parts = []
  let current = []
  let active = false
  for (const line of lines) {
    if (line.startsWith(marker)) {
      if (active && current.length) parts.push(current.join('\r\n').replace(/\r?\n$/, ''))
      current = []
      active = !line.startsWith(`${marker}--`)
      if (!active) break
    } else if (active) {
      current.push(line)
    }
  }
  if (active && current.length) parts.push(current.join('\r\n'))
  return parts
}

function decodeEncodedWords(value) {
  return String(value || '').replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (_match, charset, mode, data) => {
    try {
      if (mode.toUpperCase() === 'B') {
        const binary = atob(data)
        return decodeBytes(bytesFromBinary(binary), charset)
      }
      const decoded = data.replace(/_/g, ' ').replace(/=([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      return decodeBytes(bytesFromBinary(decoded), charset)
    } catch {
      return data
    }
  })
}

function parsePart(raw, output) {
  const { headerText, bodyText } = splitHeaderBody(raw)
  const headers = parseHeaders(headerText)
  const type = parseParameters(headers['content-type'] || 'text/plain; charset=utf-8')
  const disposition = parseParameters(headers['content-disposition'] || '')
  const transfer = headers['content-transfer-encoding'] || ''
  const filename = resolveFilename(disposition, type)
  if (type.value.startsWith('multipart/')) {
    const children = splitMultipart(bodyText, type.parameters.boundary)
    for (const child of children) parsePart(child, output)
    return
  }

  const bytes = decodeTransfer(bodyText.replace(/\r?\n$/, ''), transfer)
  const contentId = (headers['content-id'] || '').replace(/^<|>$/g, '')
  const part = {
    contentType: type.value || 'application/octet-stream',
    charset: type.parameters.charset || 'utf-8',
    disposition: disposition.value || '',
    filename: decodeEncodedWords(filename),
    contentId,
    bytes,
  }

  if (filename || disposition.value === 'attachment' || disposition.value === 'inline') {
    if (output.attachments.length >= MAX_ATTACHMENTS) {
      output.attachmentWarnings.push('Attachment count limit reached; additional attachments were omitted.')
      return
    }
    const metadata = { filename: part.filename || ('attachment-' + (output.attachments.length + 1)), contentType: part.contentType, size: bytes.length, contentId: part.contentId || undefined, inline: disposition.value === 'inline' || Boolean(part.contentId) }
    if (bytes.length > MAX_ATTACHMENT_BYTES) {
      output.attachmentWarnings.push('An attachment exceeded the 10 MB processing limit and was omitted.')
      output.attachments.push({ ...metadata, available: false, reason: 'Attachment exceeds the 10 MB processing limit' })
      return
    }
    const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
    output.attachments.push({ ...metadata, content: btoa(binary), available: true })
    return
  }

  if (part.contentType === 'text/plain') output.text.push(decodeBytes(bytes, part.charset))
  else if (part.contentType === 'text/html') output.html.push(decodeBytes(bytes, part.charset))
}

export function parseMimeMessage(rawMessage) {
  const { headerText } = splitHeaderBody(rawMessage)
  const headers = parseHeaders(headerText)
  const output = { text: [], html: [], attachments: [], attachmentWarnings: [] }
  parsePart(rawMessage, output)
  return {
    headers: {
      from: decodeEncodedWords(headers.from || ''),
      to: decodeEncodedWords(headers.to || ''),
      cc: decodeEncodedWords(headers.cc || ''),
      subject: decodeEncodedWords(headers.subject || '') || '(No subject)',
      date: headers.date || '',
      messageId: headers['message-id'] || '',
      inReplyTo: headers['in-reply-to'] || '',
      references: headers.references || '',
      replyTo: headers['reply-to'] || '',
    },
    body: output.text.join('\n\n').trim(),
    html: output.html.join('\n').trim(),
    attachments: output.attachments,
    attachmentWarnings: output.attachmentWarnings,
  }
}

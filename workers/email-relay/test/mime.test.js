import test from 'node:test'
import assert from 'node:assert/strict'
import { parseMimeMessage } from '../mime.js'

test('parses plain text messages and unfolds headers', () => {
  const message = [
    'From: Example Sender <sender@example.com>',
    'To: recipient@example.com',
    'Subject: A long',
    ' continuation',
    'Message-ID: <one@example.com>',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    'Hello=20world=21',
  ].join('\r\n')
  const parsed = parseMimeMessage(message)
  assert.equal(parsed.headers.subject, 'A long continuation')
  assert.equal(parsed.headers.messageId, '<one@example.com>')
  assert.equal(parsed.body, 'Hello world!')
  assert.equal(parsed.attachments.length, 0)
})

test('parses multipart alternative text and HTML bodies', () => {
  const message = [
    'From: sender@example.com',
    'Subject: Multipart',
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="mix-boundary"',
    '',
    '--mix-boundary',
    'Content-Type: text/plain; charset=utf-8',
    '',
    'Plain version',
    '--mix-boundary',
    'Content-Type: text/html; charset=utf-8',
    '',
    '<p>HTML version</p>',
    '--mix-boundary--',
    '',
  ].join('\r\n')
  const parsed = parseMimeMessage(message)
  assert.equal(parsed.body, 'Plain version')
  assert.equal(parsed.html, '<p>HTML version</p>')
})

test('extracts base64 attachments without corrupting bytes', () => {
  const message = [
    'From: sender@example.com',
    'Subject: File',
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="file-boundary"',
    '',
    '--file-boundary',
    'Content-Type: text/plain; charset=utf-8',
    '',
    'See attached.',
    '--file-boundary',
    'Content-Type: application/octet-stream; name="sample.bin"',
    'Content-Disposition: attachment; filename="sample.bin"',
    'Content-Transfer-Encoding: base64',
    '',
    'AAECAwQ=',
    '--file-boundary--',
    '',
  ].join('\r\n')
  const parsed = parseMimeMessage(message)
  assert.equal(parsed.body, 'See attached.')
  assert.equal(parsed.attachments[0].filename, 'sample.bin')
  assert.equal(parsed.attachments[0].size, 5)
  assert.equal(parsed.attachments[0].content, 'AAECAwQ=')
})

test('handles malformed or absent headers without throwing', () => {
  const parsed = parseMimeMessage('This is not a valid RFC 5322 message')
  assert.equal(parsed.headers.subject, '(No subject)')
  assert.equal(parsed.body, '')
  assert.deepEqual(parsed.attachments, [])
})

test('sanitizes attachment filenames and decodes RFC 2231 filename parameters', () => {
  const message = [
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="safe-boundary"',
    '',
    '--safe-boundary',
    'Content-Type: application/pdf',
    "Content-Disposition: attachment; filename*=UTF-8''quarterly%20report.pdf",
    'Content-Transfer-Encoding: base64',
    '',
    'JVBERi0=',
    '--safe-boundary',
    'Content-Type: application/octet-stream',
    'Content-Disposition: attachment; filename="../../private.txt"',
    '',
    'safe',
    '--safe-boundary--',
    '',
  ].join('\\r\\n')
  const parsed = parseMimeMessage(message)
  assert.equal(parsed.attachments[0].filename, 'quarterly report.pdf')
  assert.equal(parsed.attachments[1].filename, '_.._private.txt')
  assert.equal(parsed.attachments[0].available, true)
})

test('records oversized attachments as unavailable instead of exposing their content', () => {
  const payload = 'A'.repeat(10 * 1024 * 1024 + 1)
  const message = [
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="large-boundary"',
    '',
    '--large-boundary',
    'Content-Type: application/octet-stream',
    'Content-Disposition: attachment; filename="large.bin"',
    'Content-Transfer-Encoding: 8bit',
    '',
    payload,
    '--large-boundary--',
    '',
  ].join('\\r\\n')
  const parsed = parseMimeMessage(message)
  assert.equal(parsed.attachments[0].available, false)
  assert.equal(parsed.attachments[0].content, undefined)
  assert.match(parsed.attachments[0].reason, /10 MB/)
  assert.equal(parsed.attachmentWarnings.length, 1)
})

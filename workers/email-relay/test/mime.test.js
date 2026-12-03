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
  assert.equal(parsed.attachments[0].size, 4)
  assert.equal(parsed.attachments[0].content, 'AAECAwQ=')
})

test('handles malformed or absent headers without throwing', () => {
  const parsed = parseMimeMessage('This is not a valid RFC 5322 message')
  assert.equal(parsed.headers.subject, '(No subject)')
  assert.equal(parsed.body, '')
  assert.deepEqual(parsed.attachments, [])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { SocketReader } from '../socket-reader.js'

const streamFrom = (chunks) => new ReadableStream({
  start(controller) {
    for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk))
    controller.close()
  },
})

const bytesFrom = (chunks) => new ReadableStream({
  start(controller) {
    for (const chunk of chunks) controller.enqueue(Uint8Array.from(chunk))
    controller.close()
  },
})

test('line reader preserves bytes after CRLF and handles fragmented lines', async () => {
  const reader = new SocketReader(streamFrom(['* OK hello\\r', '\\nA1 OK done\\r\\n']))
  assert.equal(await reader.line(), '* OK hello')
  assert.equal(await reader.line(), 'A1 OK done')
  assert.equal(await reader.line(), '')
  reader.release()
})

test('exact consumes precisely the advertised literal byte count and retains trailing protocol bytes', async () => {
  const reader = new SocketReader(bytesFrom([[0x41, 0x00], [0x42, 0x43, 0x0d, 0x0a]]))
  assert.equal(await reader.exact(3), 'A\\u0000B')
  assert.equal(await reader.line(), 'C')
  reader.release()
})

test('exact reads literals split across multiple socket chunks', async () => {
  const reader = new SocketReader(bytesFrom([[0xE2], [0x82], [0xAC, 0x21]]))
  assert.equal(await reader.exact(3), 'â\\u0082¬')
  assert.equal(await reader.exact(1), '!')
  reader.release()
})

test('exact rejects negative, fractional and oversized literal lengths', async () => {
  const reader = new SocketReader(streamFrom([]))
  await assert.rejects(reader.exact(-1), /25 MB limit/)
  await assert.rejects(reader.exact(1.5), /25 MB limit/)
  await assert.rejects(reader.exact(25 * 1024 * 1024 + 1), /25 MB limit/)
  reader.release()
})

test('exact rejects truncated literals instead of returning partial data', async () => {
  const reader = new SocketReader(bytesFrom([[0x41, 0x42]]))
  await assert.rejects(reader.exact(3), /Unexpected end of stream inside IMAP literal/)
  reader.release()
})

test('line returns a final unterminated server line on EOF', async () => {
  const reader = new SocketReader(streamFrom(['* BYE server closing']))
  assert.equal(await reader.line(), '* BYE server closing')
  assert.equal(await reader.line(), '')
  reader.release()
})

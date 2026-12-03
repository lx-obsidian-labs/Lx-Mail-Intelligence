const decoder = new TextDecoder()
const IO_TIMEOUT_MS = 15000

const withTimeout = (promise, ms, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) => {
      const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
      promise.then(() => clearTimeout(timer), () => clearTimeout(timer))
    }),
  ])

export class SocketReader {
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

import type { AuthUser } from '../types'

const ACCOUNT_KEY = 'lx-auth-account'
const SESSION_KEY = 'lx-auth-session'
const ITERATIONS = 210000
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000
const SESSION_MS = 12 * 60 * 60 * 1000

interface StoredAccount {
  name: string
  email: string
  salt: string
  hash: string
  iterations: number
  createdAt: string
}

export interface StoredSession {
  user: AuthUser
  issuedAt: string
  expiresAt: string
  remember: boolean
}

const normalizeEmail = (email: string) => email.trim().toLowerCase()

const toBase64 = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

const fromBase64 = (value: string) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0))

const encodeText = (value: string) => new TextEncoder().encode(value)

const deriveHash = async (password: string, salt: Uint8Array, iterations: number) => {
  if (!crypto?.subtle) {
    throw new Error('Secure cryptography is not available in this environment')
  }
  const key = await crypto.subtle.importKey('raw', encodeText(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256,
  )
  return toBase64(bits)
}

const readJson = <T,>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

const writeJson = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    return
  }
}

export const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

export const validatePassword = (password: string) => password.length >= 8

export const hasAccount = () => Boolean(readJson<StoredAccount>(ACCOUNT_KEY))

export const accountEmail = () => readJson<StoredAccount>(ACCOUNT_KEY)?.email ?? ''

export const displayNameForEmail = (email: string) => {
  const local = normalizeEmail(email).split('@')[0] ?? ''
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export const register = async ({
  name,
  email,
  password,
}: {
  name: string
  email: string
  password: string
}): Promise<AuthUser> => {
  const cleanEmail = normalizeEmail(email)
  if (name.trim().length < 2) throw new Error('Enter your name.')
  if (!validateEmail(cleanEmail)) throw new Error('Enter a valid email address.')
  if (!validatePassword(password)) throw new Error('Password must be at least 8 characters.')

  const existing = readJson<StoredAccount>(ACCOUNT_KEY)
  if (existing && existing.email !== cleanEmail) {
    throw new Error('An account already exists on this device. Sign in instead.')
  }

  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await deriveHash(password, salt, ITERATIONS)
  const createdAt = new Date().toISOString()

  writeJson(ACCOUNT_KEY, {
    name: name.trim(),
    email: cleanEmail,
    salt: toBase64(salt.buffer),
    hash,
    iterations: ITERATIONS,
    createdAt,
  } satisfies StoredAccount)

  return {
    id: `user-${cleanEmail}`,
    name: name.trim(),
    email: cleanEmail,
    createdAt,
  }
}

export const verify = async (email: string, password: string): Promise<AuthUser> => {
  const account = readJson<StoredAccount>(ACCOUNT_KEY)
  if (!account) throw new Error('No account on this device yet. Create one first.')
  if (normalizeEmail(email) !== account.email) {
    throw new Error('Incorrect email or password.')
  }

  const hash = await deriveHash(password, fromBase64(account.salt), account.iterations)
  if (hash !== account.hash) throw new Error('Incorrect email or password.')

  return {
    id: `user-${account.email}`,
    name: account.name,
    email: account.email,
    createdAt: account.createdAt,
  }
}

export const saveSession = (user: AuthUser, remember: boolean) => {
  const issuedAt = new Date()
  const expiresAt = new Date(issuedAt.getTime() + (remember ? REMEMBER_MS : SESSION_MS))
  writeJson(SESSION_KEY, {
    user,
    issuedAt: issuedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    remember,
  } satisfies StoredSession)
}

export const loadSession = (): StoredSession | null => {
  const session = readJson<StoredSession>(SESSION_KEY)
  if (!session) return null
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
  return session
}

export const clearSession = () => {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    return
  }
}

export const startDemoSession = (): AuthUser => {
  const user: AuthUser = {
    id: 'demo-user',
    name: 'Alex Morgan',
    email: 'alex@acidlabs.io',
    createdAt: new Date().toISOString(),
    demo: true,
  }
  saveSession(user, true)
  return user
}

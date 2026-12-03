import { createAuthClient } from '@neon/auth'
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters'
import type { AuthUser } from '../types'

const PROFILE_KEY = 'lx-auth-profile'
const DEMO_KEY = 'lx-auth-demo'
const env = (import.meta as { env: Record<string, string | undefined> }).env
const authUrl = env.VITE_NEON_AUTH_URL
if (!authUrl) console.warn('VITE_NEON_AUTH_URL is not configured; account sign-in is unavailable.')

export const authClient = createAuthClient(authUrl ?? 'https://invalid.local', {
  adapter: BetterAuthReactAdapter(),
})
export interface StoredSession { user: AuthUser; issuedAt: string; expiresAt: string; remember: boolean }
const normalizeEmail = (email: string) => email.trim().toLowerCase()
const readProfile = (): AuthUser | null => {
  try { const value = localStorage.getItem(PROFILE_KEY); return value ? JSON.parse(value) as AuthUser : null } catch { return null }
}
const saveProfile = (user: AuthUser | null) => {
  try { if (user) localStorage.setItem(PROFILE_KEY, JSON.stringify(user)); else localStorage.removeItem(PROFILE_KEY) } catch { /* UI cache only */ }
}
const mapUser = (user: { id: string; name?: string | null; email: string; createdAt?: Date | string }): AuthUser => ({
  id: user.id, name: user.name?.trim() || user.email.split('@')[0], email: user.email,
  createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
})
export const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
export const validatePassword = (password: string) => password.length >= 8
export const hasAccount = () => Boolean(readProfile())
export const accountEmail = () => readProfile()?.email ?? ''
export const displayNameForEmail = (email: string) => normalizeEmail(email).split('@')[0].split(/[._-]+/).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')

export const register = async ({ name, email, password }: { name: string; email: string; password: string }): Promise<AuthUser> => {
  if (name.trim().length < 2) throw new Error('Enter your name.')
  if (!validateEmail(email)) throw new Error('Enter a valid email address.')
  if (!validatePassword(password)) throw new Error('Password must be at least 8 characters.')
  const { data, error } = await authClient.signUp.email({ name: name.trim(), email: normalizeEmail(email), password })
  if (error || !data?.user) throw new Error(error?.message || 'Account registration failed.')
  const user = mapUser(data.user); saveProfile(user); return user
}
export const verify = async (email: string, password: string): Promise<AuthUser> => {
  if (!validateEmail(email) || !password) throw new Error('Enter your email and password.')
  const { data, error } = await authClient.signIn.email({ email: normalizeEmail(email), password })
  if (error || !data?.user) throw new Error(error?.message || 'Incorrect email or password.')
  const user = mapUser(data.user); saveProfile(user); return user
}
export const saveSession = (user: AuthUser, _remember: boolean) => {
  if (!user.demo) saveProfile(user)
  else { try { localStorage.setItem(DEMO_KEY, '1') } catch { /* ignore */ } }
}
export const loadSession = (): StoredSession | null => {
  const user = readProfile()
  if (user) return { user, issuedAt: user.createdAt, expiresAt: '', remember: true }
  try {
    if (localStorage.getItem(DEMO_KEY) === '1') return {
      user: { id: 'demo-user', name: 'Alex Morgan', email: 'alex@acidlabs.io', createdAt: new Date().toISOString(), demo: true },
      issuedAt: new Date().toISOString(), expiresAt: '', remember: true,
    }
  } catch { /* ignore */ }
  return null
}
export const restoreSession = async (): Promise<AuthUser | null> => {
  try { if (localStorage.getItem(DEMO_KEY) === '1') return loadSession()?.user ?? null } catch { /* ignore */ }
  const { data, error } = await authClient.getSession()
  if (error || !data?.user) { saveProfile(null); return null }
  const user = mapUser(data.user); saveProfile(user); return user
}
export const getAuthToken = async (): Promise<string> => {
  const { data, error } = await authClient.token()
  if (error || !data?.token) throw new Error('Your session has expired. Please sign in again.')
  return data.token
}
export const clearSession = async () => {
  try { localStorage.removeItem(DEMO_KEY) } catch { /* ignore */ }
  saveProfile(null); await authClient.signOut()
}
export const startDemoSession = (): AuthUser => {
  const user: AuthUser = { id: 'demo-user', name: 'Alex Morgan', email: 'alex@acidlabs.io', createdAt: new Date().toISOString(), demo: true }
  saveSession(user, true); return user
}

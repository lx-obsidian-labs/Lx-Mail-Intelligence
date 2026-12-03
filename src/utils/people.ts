import { contacts } from '../data/mockData'
import type { Contact } from '../types'

export const USER = {
  name: 'Alex Morgan',
  email: 'alex@acidlabs.io',
  initials: 'AM',
  color: '#1f2937',
}

export interface ParsedAddress {
  name: string
  email: string
}

export const parseAddress = (value: string): ParsedAddress => {
  const raw = String(value ?? '').trim()
  const match = raw.match(/^\s*"?([^"<]*)"?\s*<([^>]+)>\s*$/)
  if (match) return { name: match[1].trim(), email: match[2].trim().toLowerCase() }
  const email = raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]
  return { name: '', email: (email ?? '').toLowerCase() }
}

const normalize = (value: string) => value.trim().toLowerCase()

export const getContact = (idOrEmail: string): Contact | undefined => {
  const value = String(idOrEmail ?? '').trim()
  if (!value) return undefined
  const direct = contacts.find((contact) => contact.id === value)
  if (direct) return direct
  const parsed = parseAddress(value)
  const email = normalize(parsed.email || value)
  return contacts.find((contact) => normalize(contact.email) === email)
}

export const senderName = (id: string) => {
  if (id === 'me') return 'You'
  const contact = getContact(id)
  if (contact?.name) return contact.name
  const parsed = parseAddress(id)
  if (parsed.name) return parsed.name
  if (parsed.email) return parsed.email
  return id && !id.startsWith('ext-') ? id : 'Unknown sender'
}

export const senderColor = (id: string) =>
  id === 'me' ? USER.color : getContact(id)?.color ?? '#64748b'

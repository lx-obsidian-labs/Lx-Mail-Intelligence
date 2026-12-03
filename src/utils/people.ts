import { contacts } from '../data/mockData'

export const USER = {
  name: 'Alex Morgan',
  email: 'alex@acidlabs.io',
  initials: 'AM',
  color: '#1f2937',
}

export const getContact = (id: string) => contacts.find((contact) => contact.id === id)

export const senderName = (id: string) => (id === 'me' ? 'You' : getContact(id)?.name ?? 'Unknown')

export const senderColor = (id: string) => (id === 'me' ? USER.color : getContact(id)?.color ?? '#64748b')

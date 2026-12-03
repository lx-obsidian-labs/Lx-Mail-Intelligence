import type { Contact, Insight, Theme, Thread } from '../types'

export const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()

export const contacts: Contact[] = []
export const threads: Thread[] = []
export const insights: Insight[] = []
export const themes: Theme[] = []

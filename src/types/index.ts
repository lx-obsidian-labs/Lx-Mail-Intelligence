export type View = 'home' | 'inbox' | 'intelligence' | 'relationships' | 'themes' | 'settings'

export type ThemeMode = 'light' | 'dark'

export interface AuthUser {
  id: string
  name: string
  email: string
  createdAt: string
  demo?: boolean
}

export interface Toast {
  id: string
  message: string
  tone: 'success' | 'info'
  actionLabel?: string
  action?: () => void
}

export type InsightKind = 'opportunity' | 'risk' | 'followup'

export type InsightStatus = 'open' | 'acted' | 'dismissed'

export type FolderFilter = 'all' | 'unread' | 'needs-reply' | 'starred' | 'archived'

export interface Contact {
  id: string
  name: string
  email: string
  company: string
  role: string
  color: string
  strength: number
  lastContact: string
  tags: string[]
}

export interface Attachment {
  name: string
  size: string
  contentType?: string
  contentId?: string
  inline?: boolean
}

export interface Message {
  id: string
  threadId: string
  from: string
  timestamp: string
  body: string[]
  attachments?: Attachment[]
}

export interface Thread {
  id: string
  subject: string
  participants: string[]
  unread: boolean
  starred: boolean
  needsReply: boolean
  updatedAt: string
  snippet: string
  messages: Message[]
  tags: string[]
  archived?: boolean
  participantEmails?: string[]
}

export interface Insight {
  id: string
  kind: InsightKind
  title: string
  detail: string
  threadId: string
  confidence: number
  createdAt: string
  suggestedAction: string
  status: InsightStatus
}

export interface Theme {
  id: string
  name: string
  description: string
  threadCount: number
  trend: 'up' | 'down' | 'flat'
  keywords: string[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  threadRefs?: string[]
  status?: 'live' | 'local'
  model?: string
}

export type OnboardingStep = 'workspace' | 'connect' | 'learning'

// =============================================================================
// Email (SMTP / IMAP) types
// Passwords are intentionally NOT stored in these types or in-app state.
// They live only in Cloudflare Secrets (accessed by the email-relay Worker).
// =============================================================================

export type MailSecurity = 'auto' | 'ssl' | 'starttls' | 'none'

export interface EmailAccount {
  id: string
  email: string
  name: string
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  smtpSecurity?: MailSecurity
  smtpUser: string
  imapHost: string
  imapPort: number
  imapSecure: boolean
  imapSecurity?: MailSecurity
  imapUser: string
  connected: boolean
  connectedAt: string | null
}

export interface EmailConfig {
  email?: string
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  smtpSecurity?: MailSecurity
  smtpUser: string
  imapHost: string
  imapPort: number
  imapSecure: boolean
  imapSecurity?: MailSecurity
  imapUser: string
}

export interface EmailMessage {
  to: string | string[]
  subject: string
  body: string
  html?: string
  attachments?: EmailAttachment[]
}

export interface EmailAttachment {
  filename: string
  content: string // base64
  contentType?: string
}

export interface EmailSendResult {
  success: boolean
  messageId?: string
  accepted?: string[]
  rejected?: string[]
  error?: string
}

export interface Movie {
  id: string
  title: string
  year: number
  genre: string
  director: string
  poster: string
  synopsis: string
  rating: number
}

import type { EmailAccount, EmailConfig, EmailMessage, EmailSendResult } from '../types'

const getEnv = (key: string): string | undefined =>
  (import.meta as { env: Record<string, string | undefined> }).env?.[key]

const WORKER_URL = (getEnv('VITE_CLOUDFLARE_WORKER_EMAIL_URL') ?? '').replace(/\/$/, '')

export interface EmailTestResult {
  success: boolean
  smtp: boolean
  imap: boolean
  error?: string
}

export interface FetchedEmail {
  id: string
  from: string
  to?: string
  subject: string
  date: string
  body: string
  html?: string
  uid?: string
  uidValidity?: number
  messageId?: string
  inReplyTo?: string
  references?: string
  flags?: string[]
  parseError?: string
  attachments?: { filename: string; contentType: string; size: number; contentId?: string; inline?: boolean }[]
}

const requireWorker = () => {
  if (!WORKER_URL || WORKER_URL.includes('example.workers.dev')) {
    throw new Error('Email relay is not configured. Set VITE_CLOUDFLARE_WORKER_EMAIL_URL.')
  }
}

const request = async (path: string, payload: Record<string, unknown>) => {
  requireWorker()
  const response = await fetch(`${WORKER_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(
      String(data.error ?? data.message ?? `Email relay request failed (${response.status})`),
    )
  }
  return data
}

const accountPayload = (account: EmailAccount) => ({
  email: account.email || account.smtpUser || account.imapUser,
  smtpUser: account.smtpUser || account.email,
  imapUser: account.imapUser || account.email,
  smtpSecurity: account.smtpSecurity ?? (account.smtpSecure ? 'ssl' : 'starttls'),
  imapSecurity: account.imapSecurity ?? (account.imapSecure ? 'ssl' : 'starttls'),
  smtpHost: account.smtpHost,
  smtpPort: account.smtpPort,
  smtpSecure: account.smtpSecure,
  imapHost: account.imapHost,
  imapPort: account.imapPort,
  imapSecure: account.imapSecure,
})

export const emailClient = {
  isConfigured: () => Boolean(WORKER_URL) && !WORKER_URL.includes('example.workers.dev'),

  async health(): Promise<{ ok: boolean; service: string; version: string }> {
    requireWorker()
    const response = await fetch(`${WORKER_URL}/api/email/health`)
    if (!response.ok) throw new Error('Email relay is unavailable')
    return response.json()
  },

  /**
   * Test SMTP + IMAP authentication through the relay. The mailbox password is
   * sent directly to the Worker over HTTPS for this request only: it is not
   * stored in-app, logged, or persisted between sessions.
   */
  async testConnection(account: EmailAccount, password: string): Promise<EmailTestResult> {
    try {
      const data = await request('/api/email/test', {
        ...accountPayload(account),
        smtpPassword: password,
        imapPassword: password,
      })
      return {
        success: Boolean(data.success),
        smtp: Boolean(data.smtp),
        imap: Boolean(data.imap),
        error: data.smtpError || data.imapError || data.error || undefined,
      }
    } catch (error) {
      return {
        success: false,
        smtp: false,
        imap: false,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  },

  async sendEmail(
    account: EmailAccount,
    password: string,
    message: EmailMessage,
  ): Promise<EmailSendResult> {
    try {
      const data = await request('/api/email/send', {
        ...accountPayload(account),
        smtpPassword: password,
        smtpUser: account.smtpUser || account.email,
        to: message.to,
        subject: message.subject,
        body: message.body,
        html: message.html,
      })
      return {
        success: Boolean(data.success),
        messageId: data.messageId,
        accepted: data.accepted ?? [],
        rejected: data.rejected ?? [],
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  },

  async fetchMessages(
    account: EmailAccount,
    password: string,
    limit = 20,
  ): Promise<FetchedEmail[]> {
    const data = await request('/api/email/fetch', {
      ...accountPayload(account),
      imapPassword: password,
      imapUser: account.imapUser || account.email,
      limit,
    })
    return (data.messages ?? []) as FetchedEmail[]
  },

  buildConfigFromEnv(): EmailConfig {
    return {
      smtpHost: getEnv('VITE_SMTP_HOST') ?? '',
      smtpPort: Number(getEnv('VITE_SMTP_PORT') ?? 587),
      smtpSecure: getEnv('VITE_SMTP_SECURE') === 'true',
      smtpUser: getEnv('VITE_SMTP_USER') ?? '',
      imapHost: getEnv('VITE_IMAP_HOST') ?? '',
      imapPort: Number(getEnv('VITE_IMAP_PORT') ?? 993),
      imapSecure: getEnv('VITE_IMAP_SECURE') === 'true',
      imapUser: getEnv('VITE_IMAP_USER') ?? '',
    }
  },
}

export type { EmailAccount, EmailConfig, EmailMessage, EmailSendResult }

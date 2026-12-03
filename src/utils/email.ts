import type { EmailAccount, EmailConfig, EmailMessage, EmailSendResult } from '../types'

const getEnv = (key: string): string | undefined => {
  // Vite exposes variables prefixed with VITE_ to the client.
  // These values are injected at build time; never hard-code credentials here.
  return (import.meta as { env: Record<string, string | undefined> }).env?.[key]
}

const CLOUDFLARE_WORKER_URL = getEnv('VITE_CLOUDFLARE_WORKER_EMAIL_URL') ?? ''

/**
 * Thin client wrapper around the Cloudflare email-relay Worker.
 * The Worker (not this app) holds SMTP/IMAP passwords in Cloudflare Secrets.
 * This module only sends the user's email address and message metadata.
 */
export const emailClient = {
  /**
   * Test whether the configured mail account can reach its SMTP/IMAP servers
   * through the Cloudflare relay. Returns true when reachable.
   */
  async testConnection(account: EmailAccount): Promise<boolean> {
    const response = await fetch(`${CLOUDFLARE_WORKER_URL}/api/email/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: account.email,
        smtpHost: account.smtpHost,
        smtpPort: account.smtpPort,
        smtpSecure: account.smtpSecure,
        imapHost: account.imapHost,
        imapPort: account.imapPort,
        imapSecure: account.imapSecure,
      }),
    })
    return response.ok
  },

  /**
   * Send an email via SMTP through the Cloudflare relay.
   * The password is looked up by the Worker from Cloudflare Secrets.
   */
  async sendEmail(account: EmailAccount, message: EmailMessage): Promise<EmailSendResult> {
    const response = await fetch(`${CLOUDFLARE_WORKER_URL}/api/email/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: account.email,
        to: message.to,
        subject: message.subject,
        body: message.body,
        html: message.html,
        attachments: message.attachments ?? [],
      }),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      return { success: false, error: error.message ?? 'Failed to send email' }
    }

    const result = await response.json()
    return {
      success: true,
      messageId: result.messageId,
      accepted: result.accepted ?? [],
      rejected: result.rejected ?? [],
    }
  },

  /**
   * Fetch recent messages from an IMAP inbox via the Cloudflare relay.
   */
  async fetchMessages(account: EmailAccount, limit = 50): Promise<EmailMessage[]> {
    const response = await fetch(
      `${CLOUDFLARE_WORKER_URL}/api/email/fetch?email=${encodeURIComponent(account.email)}&limit=${limit}`,
      {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      },
    )

    if (!response.ok) {
      throw new Error(`Failed to fetch messages: ${response.status}`)
    }

    const data = await response.json()
    return data.messages ?? []
  },

  /**
   * Build an EmailConfig from environment variables (hosts/ports only — no passwords).
   */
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
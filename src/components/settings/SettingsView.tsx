import { useState } from 'react'
import { ArrowLeft, Mail, Send, ShieldCheck, Sparkles } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import type { EmailAccount } from '../../types'
import {
  Button,
  Input,
  Label,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
} from '../common/Primitives'

export default function SettingsView() {
  const { state, actions } = useApp()
  const [smtpHost, setSmtpHost] = useState(state.emailConfig?.smtpHost ?? '')
  const [smtpPort, setSmtpPort] = useState(state.emailConfig?.smtpPort ?? 587)
  const [smtpSecure, setSmtpSecure] = useState(state.emailConfig?.smtpSecure ?? false)
  const [smtpUser, setSmtpUser] = useState(state.emailConfig?.smtpUser ?? '')
  const [imapHost, setImapHost] = useState(state.emailConfig?.imapHost ?? '')
  const [imapPort, setImapPort] = useState(state.emailConfig?.imapPort ?? 993)
  const [imapSecure, setImapSecure] = useState(state.emailConfig?.imapSecure ?? true)
  const [imapUser, setImapUser] = useState(state.emailConfig?.imapUser ?? '')
  const [status, setStatus] = useState<'idle' | 'testing' | 'connected' | 'error'>('idle')
  const [statusMessage, setStatusMessage] = useState('')

  const handleConnect = async () => {
    const account: EmailAccount = {
      id: `email-${Date.now()}`,
      email: smtpUser || imapUser,
      name: smtpUser || imapUser,
      smtpHost,
      smtpPort,
      smtpSecure,
      smtpUser,
      imapHost,
      imapPort,
      imapSecure,
      imapUser,
      connected: false,
      connectedAt: null,
    }

    setStatus('testing')
    setStatusMessage('Testing connection to mail servers...')

    try {
      await actions.connectEmail(account)
      setStatus('connected')
      setStatusMessage('Mailbox connected successfully.')
    } catch {
      setStatus('error')
      setStatusMessage('Connection test failed. Check your settings and try again.')
    }
  }
  return (
    <div className="settings-view">
      <div className="view-header">
        <button
          className="icon-button"
          onClick={() => actions.setView('home')}
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <p className="eyebrow">Mailbox Connection</p>
          <h1>Settings</h1>
          <p className="view-header__lead">
            Configure SMTP (sending) and IMAP (receiving) for your client mailboxes.
            Passwords are stored securely in Cloudflare — never in this app.
          </p>
        </div>
      </div>

      <Card className="settings-card">
        <CardHeader>
          <CardTitle>
            <Mail size={20} /> SMTP &amp; IMAP Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="settings-grid">
            <div className="field-group">
              <Label htmlFor="smtpHost">SMTP Host</Label>
              <Input
                id="smtpHost"
                value={smtpHost}
                onChange={(e) => setSmtpHost(e.target.value)}
                placeholder="smtp.example.com"
              />
              <span className="field-hint">
                e.g. smtp.gmail.com, smtp.office365.com
              </span>
            </div>

            <div className="field-group">
              <Label htmlFor="smtpPort">SMTP Port</Label>
              <Input
                id="smtpPort"
                type="number"
                value={String(smtpPort)}
                onChange={(e) => setSmtpPort(Number(e.target.value) || 587)}
                placeholder="587"
              />
            </div>

            <div className="field-group">
              <Label htmlFor="smtpSecure">SMTP Secure (TLS)</Label>
              <input
                id="smtpSecure"
                type="checkbox"
                checked={smtpSecure}
                onChange={(e) => setSmtpSecure(e.target.checked)}
              />
              <span className="field-hint">Enable for port 465 / 587 with TLS</span>
            </div>

            <div className="field-group">
              <Label htmlFor="smtpUser">SMTP Username (Email)</Label>
              <Input
                id="smtpUser"
                type="email"
                value={smtpUser}
                onChange={(e) => setSmtpUser(e.target.value)}
                placeholder="you@company.com"
              />
            </div>

            <div className="field-group">
              <Label htmlFor="imapHost">IMAP Host</Label>
              <Input
                id="imapHost"
                value={imapHost}
                onChange={(e) => setImapHost(e.target.value)}
                placeholder="imap.example.com"
              />
              <span className="field-hint">
                e.g. imap.gmail.com, outlook.office365.com
              </span>
            </div>
            <div className="field-group">
              <Label htmlFor="imapPort">IMAP Port</Label>
              <Input
                id="imapPort"
                type="number"
                value={String(imapPort)}
                onChange={(e) => setImapPort(Number(e.target.value) || 993)}
                placeholder="993"
              />
            </div>

            <div className="field-group">
              <Label htmlFor="imapSecure">IMAP Secure (TLS)</Label>
              <input
                id="imapSecure"
                type="checkbox"
                checked={imapSecure}
                onChange={(e) => setImapSecure(e.target.checked)}
              />
              <span className="field-hint">Enable for port 993 with TLS</span>
            </div>

            <div className="field-group">
              <Label htmlFor="imapUser">IMAP Username (Email)</Label>
              <Input
                id="imapUser"
                type="email"
                value={imapUser}
                onChange={(e) => setImapUser(e.target.value)}
                placeholder="you@company.com"
              />
            </div>
          </div>

          <div className="security-note">
            <ShieldCheck size={16} />
            <span>
              <strong>Security:</strong> Passwords are never stored in this application.
              They are kept in Cloudflare Secrets and used only by the email-relay Worker
              when sending or fetching mail.
            </span>
          </div>

          <div className="settings-actions">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSmtpHost('')
                setSmtpPort(587)
                setSmtpSecure(false)
                setSmtpUser('')
                setImapHost('')
                setImapPort(993)
                setImapSecure(true)
                setImapUser('')
              }}
            >
              Clear
            </Button>
            <Button
              type="button"
              onClick={handleConnect}
              disabled={status === 'testing'}
            >
              {status === 'testing' ? (
                <>
                  <Sparkles size={16} className="animate-spin" />
                  Testing…
                </>
              ) : (
                <>
                  <Send size={16} />
                  Test &amp; Connect
                </>
              )}
            </Button>
          </div>

          {statusMessage && (
            <div className={`status-banner status--${status}`}>
              {statusMessage}
            </div>
          )}
        </CardContent>
      </Card>

      {state.emailConnected && state.emailAccount && (
        <Card className="settings-card">
          <CardHeader>
            <CardTitle>
              <Sparkles size={20} /> Connected Mailbox
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="account-info">
              <div className="info-row">
                <span>Email:</span>
                <strong>{state.emailAccount.email}</strong>
              </div>
              <div className="info-row">
                <span>SMTP:</span>
                <span>{state.emailAccount.smtpHost}:{state.emailAccount.smtpPort}</span>
              </div>
              <div className="info-row">
                <span>IMAP:</span>
                <span>{state.emailAccount.imapHost}:{state.emailAccount.imapPort}</span>
              </div>
              <div className="info-row">
                <span>Status:</span>
                <Badge tone="connected">Connected</Badge>
              </div>
            </div>
            <Button type="button" variant="ghost" onClick={actions.disconnectEmail}>
              Disconnect
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="settings-footer">
        <Badge tone="info">
          v{import.meta.env.VITE_APP_VERSION ?? '1.0.11'}
        </Badge>
        <span>Credentials stored in Cloudflare Secrets</span>
      </div>
    </div>
  )
}
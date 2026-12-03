import { useState } from 'react'
import { ArrowLeft, Download, Mail, Send, ShieldCheck, Sparkles } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import type { EmailAccount, MailSecurity } from '../../types'
import {
  Button,
  Input,
  Label,
  Select,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
} from '../common/Primitives'

const resolveSecurity = (security: MailSecurity | undefined, secure: boolean | undefined): MailSecurity =>
  security ?? (secure ? 'ssl' : 'starttls')

const securityLabel: Record<MailSecurity, string> = {
  auto: 'Auto-detect',
  ssl: 'SSL/TLS',
  starttls: 'STARTTLS',
  none: 'None',
}

export default function SettingsView() {
  const { state, actions } = useApp()
  const [mailboxEmail, setMailboxEmail] = useState(state.emailConfig?.email ?? state.emailAccount?.email ?? '')
  const [smtpHost, setSmtpHost] = useState(state.emailConfig?.smtpHost ?? '')
  const [smtpPort, setSmtpPort] = useState(state.emailConfig?.smtpPort ?? 587)
  const [smtpSecurity, setSmtpSecurity] = useState<MailSecurity>(() =>
    resolveSecurity(state.emailConfig?.smtpSecurity, state.emailConfig?.smtpSecure),
  )
  const [smtpUser, setSmtpUser] = useState(state.emailConfig?.smtpUser ?? '')
  const [imapHost, setImapHost] = useState(state.emailConfig?.imapHost ?? '')
  const [imapPort, setImapPort] = useState(state.emailConfig?.imapPort ?? 993)
  const [imapSecurity, setImapSecurity] = useState<MailSecurity>(() =>
    resolveSecurity(state.emailConfig?.imapSecurity, state.emailConfig?.imapSecure),
  )
  const [imapUser, setImapUser] = useState(state.emailConfig?.imapUser ?? '')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<'idle' | 'testing' | 'connected' | 'error'>('idle')
  const [statusMessage, setStatusMessage] = useState('')
  const [fetchLimit, setFetchLimit] = useState(20)

  const handleSmtpMode = (mode: MailSecurity) => {
    setSmtpSecurity(mode)
    if (mode === 'ssl') setSmtpPort(465)
    else if (mode === 'starttls') setSmtpPort(587)
    else if (mode === 'none') setSmtpPort(25)
  }

  const handleImapMode = (mode: MailSecurity) => {
    setImapSecurity(mode)
    if (mode === 'ssl') setImapPort(993)
    else if (mode === 'starttls') setImapPort(143)
    else if (mode === 'none') setImapPort(143)
  }

  const handleSmtpPort = (next: number) => {
    setSmtpPort(next)
    if (smtpSecurity !== 'auto') return
    if (next === 465) setSmtpSecurity('ssl')
    else if (next === 587) setSmtpSecurity('starttls')
    else if (next === 25) setSmtpSecurity('none')
  }

  const handleImapPort = (next: number) => {
    setImapPort(next)
    if (imapSecurity !== 'auto') return
    if (next === 993) setImapSecurity('ssl')
    else if (next === 143) setImapSecurity('starttls')
  }

  const handleConnect = async () => {
    const account: EmailAccount = {
      id: state.emailAccount?.id ?? `email-${Date.now()}`,
      email: mailboxEmail.trim(),
      name: mailboxEmail.trim(),
      smtpHost,
      smtpPort,
      smtpSecure: smtpSecurity === 'ssl',
      smtpSecurity,
      smtpUser,
      imapHost,
      imapPort,
      imapSecure: imapSecurity === 'ssl',
      imapSecurity,
      imapUser,
      connected: false,
      connectedAt: null,
    }

    if (!mailboxEmail.trim()) {
      setStatus('error')
      setStatusMessage('Enter the mailbox email address used as the From address.')
      return
    }

    if (!password) {
      setStatus('error')
      setStatusMessage('Enter your mailbox password to test the connection.')
      return
    }

    setStatus('testing')
    setStatusMessage('Testing connection to mail servers...')

    const ok = await actions.connectEmail(account, password)
    if (ok) {
      setStatus('connected')
      setStatusMessage('Mailbox connected. Password was used for this session only.')
    } else {
      setStatus('error')
      setStatusMessage('Connection test failed. Check host, port, secure mode, and password.')
    }
  }

  const handleFetch = async () => {
    if (!password && !state.emailConnected) {
      setStatus('error')
      setStatusMessage('Enter your mailbox password to fetch messages.')
      return
    }
    setStatus('testing')
    setStatusMessage('Fetching recent messages...')
    await actions.fetchEmails(fetchLimit, password || undefined)
    setStatus(state.emailConnected ? 'connected' : 'idle')
    setStatusMessage('Fetch complete.')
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
            Your password is used only for the current request — never stored.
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
            <div className="field-group field-group--full">
              <Label htmlFor="mailboxEmail">Mailbox email address (From)</Label>
              <Input id="mailboxEmail" type="email" value={mailboxEmail} onChange={(e) => setMailboxEmail(e.target.value)} placeholder="you@company.com" />
              <span className="field-hint">This is the address recipients see. SMTP and IMAP login usernames may be different.</span>
            </div>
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
                onChange={(e) => handleSmtpPort(Number(e.target.value) || 587)}
                placeholder="587"
              />
            </div>

            <div className="field-group">
              <Label htmlFor="smtpSecurity">SMTP Connection Type</Label>
              <Select
                id="smtpSecurity"
                value={smtpSecurity}
                onChange={(e) => handleSmtpMode(e.target.value as MailSecurity)}
              >
                <option value="auto">Auto-detect (recommended)</option>
                <option value="ssl">SSL/TLS — implicit, port 465</option>
                <option value="starttls">STARTTLS — upgrade, port 587</option>
                <option value="none">None — plain, not secure</option>
              </Select>
              <span className="field-hint">Credentials are never sent unless TLS is established. Use SSL/TLS on 465 or STARTTLS on 587.</span>
            </div>

            <div className="field-group">
              <Label htmlFor="smtpUser">SMTP Username (full email)</Label>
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
                onChange={(e) => handleImapPort(Number(e.target.value) || 993)}
                placeholder="993"
              />
            </div>

            <div className="field-group">
              <Label htmlFor="imapSecurity">IMAP Connection Type</Label>
              <Select
                id="imapSecurity"
                value={imapSecurity}
                onChange={(e) => handleImapMode(e.target.value as MailSecurity)}
              >
                <option value="auto">Auto-detect (recommended)</option>
                <option value="ssl">SSL/TLS — implicit, port 993</option>
                <option value="starttls">STARTTLS — upgrade, port 143</option>
                <option value="none">None — plain, not secure</option>
              </Select>
              <span className="field-hint">Auto tries SSL/TLS first, then STARTTLS.</span>
            </div>

            <div className="field-group">
              <Label htmlFor="imapUser">IMAP Username (full email)</Label>
              <Input
                id="imapUser"
                type="email"
                value={imapUser}
                onChange={(e) => setImapUser(e.target.value)}
                placeholder="you@company.com"
              />
            </div>

            <div className="field-group field-group--full">
              <Label htmlFor="mailboxPassword">Mailbox password (session only)</Label>
              <Input
                id="mailboxPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="App password or mailbox password"
              />
              <span className="field-hint">
                Sent over HTTPS to the relay for this action only — never stored in the app.
              </span>
            </div>
          </div>

          <div className="security-note">
            <ShieldCheck size={16} />
            <span>
              <strong>Security:</strong> Mailbox passwords are not stored in this application.
              They are used only for the current connect, send, or fetch request through the
              Cloudflare relay.
            </span>
          </div>

          <div className="settings-actions">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSmtpHost('')
                setSmtpPort(587)
                setSmtpSecurity('auto')
                setSmtpUser('')
                setImapHost('')
                setImapPort(993)
                setImapSecurity('auto')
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
                <span>
                  {state.emailAccount.smtpHost}:{state.emailAccount.smtpPort} ·{' '}
                  {securityLabel[resolveSecurity(state.emailAccount.smtpSecurity, state.emailAccount.smtpSecure)]}
                </span>
              </div>
              <div className="info-row">
                <span>IMAP:</span>
                <span>
                  {state.emailAccount.imapHost}:{state.emailAccount.imapPort} ·{' '}
                  {securityLabel[resolveSecurity(state.emailAccount.imapSecurity, state.emailAccount.imapSecure)]}
                </span>
              </div>
              <div className="info-row">
                <span>Status:</span>
                <Badge tone="connected">Connected</Badge>
              </div>
            </div>
            <div className="settings-actions settings-actions--inline">
              <div className="fetch-controls">
                <label htmlFor="fetchLimit">Messages</label>
                <Input
                  id="fetchLimit"
                  type="number"
                  value={String(fetchLimit)}
                  onChange={(e) => setFetchLimit(Math.max(1, Math.min(100, Number(e.target.value) || 20)))}
                />
              </div>
              <Button type="button" variant="outline" onClick={handleFetch} disabled={status === 'testing'}>
                <Download size={16} /> Fetch Inbox
              </Button>
              <Button type="button" variant="ghost" onClick={actions.disconnectEmail}>
                Disconnect
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="settings-footer">
        <Badge tone="info">
          v{import.meta.env.VITE_APP_VERSION ?? '1.0.11'}
        </Badge>
        <span>Passwords used per-request, never stored</span>
      </div>
    </div>
  )
}
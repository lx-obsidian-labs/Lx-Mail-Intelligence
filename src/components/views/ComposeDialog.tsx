import { useState } from 'react'
import { X, Send } from 'lucide-react'
import { useApp } from '../../state/AppContext'

interface Props { onClose: () => void }

export default function ComposeDialog({ onClose }: Props) {
  const { state, actions } = useApp()
  const [to, setTo] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const recipient = to.trim()
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(recipient)) {
      setError('Enter one valid recipient email address.')
      return
    }
    if (!state.emailConnected) {
      setError('Connect a mailbox in Settings before sending email.')
      return
    }
    setSending(true)
    setError('')
    try {
      const sent = await actions.sendEmailViaSmtp(recipient, subject.trim(), body)
      if (sent) onClose()
      else setError('The message could not be sent. Check your mailbox connection and try again.')
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'Unexpected error while sending. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="compose-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !sending) onClose()
    }}>
      <section className="compose-dialog" role="dialog" aria-modal="true" aria-labelledby="compose-title">
        <header className="compose-dialog__header">
          <div><p className="eyebrow">New message</p><h2 id="compose-title">Compose email</h2></div>
          <button type="button" className="icon-button" onClick={() => { if (!sending) onClose() }} disabled={sending} aria-label="Close composer"><X size={18} /></button>
        </header>
        <form onSubmit={submit}>
          <label className="compose-field"><span>From</span><input value={state.emailAccount?.email ?? ''} readOnly /></label>
          <label className="compose-field"><span>To</span><input autoFocus type="email" required value={to} onChange={(event) => setTo(event.target.value)} placeholder="name@example.com" /></label>
          <label className="compose-field"><span>Subject</span><input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Add a subject" /></label>
          <label className="compose-field compose-field--body"><span>Message</span><textarea required value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write your message…" rows={10} /></label>
          {error && <p className="compose-error" role="alert">{error}</p>}
          <footer className="compose-dialog__footer">
            <span>{state.emailConnected ? 'Ready to send from your connected mailbox' : 'Mailbox not connected'}</span>
            <button className="button button--primary" type="submit" disabled={sending || !to.trim() || !body.trim()}>
              <Send size={15} /> {sending ? 'Sending…' : 'Send email'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

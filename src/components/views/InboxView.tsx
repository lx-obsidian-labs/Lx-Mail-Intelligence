import { useState } from 'react'
import { Archive, ArrowRight, Clock, Paperclip, Send, Sparkles, Star, X } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import type { FolderFilter, Message } from '../../types'
import { clockLabel, dayLabel, timeAgo } from '../../utils/format'
import { getContact, senderColor, senderName, USER } from '../../utils/people'
import { Avatar, EmptyState } from '../common/Primitives'
import ComposeDialog from './ComposeDialog'

const filters: { id: FolderFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'needs-reply', label: 'Needs reply' },
  { id: 'starred', label: 'Starred' },
]

export default function InboxView() {
  const { state, actions } = useApp()
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [composeOpen, setComposeOpen] = useState(false)

  const query = state.searchQuery.trim().toLowerCase()
  const visible = state.threads
    .filter((thread) => {
      if (state.filter === 'unread' && !thread.unread) return false
      if (state.filter === 'needs-reply' && !thread.needsReply) return false
      if (state.filter === 'starred' && !thread.starred) return false
      if (!query) return true
      const names = thread.participants.map((id) => {
        const contact = getContact(id)
        return `${contact?.name ?? ''} ${contact?.company ?? ''}`
      }).join(' ')
      return `${thread.subject} ${thread.snippet} ${names} ${thread.tags.join(' ')}`.toLowerCase().includes(query)
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

  const selected = visible.find((thread) => thread.id === state.selectedThreadId) ?? visible[0]
  const relatedInsights = state.insights.filter(
    (insight) => insight.status === 'open' && insight.threadId === selected?.id,
  )

  return (
    <div className="inbox-view">
      <div className="thread-list">
        <div className="thread-list__header">
          <div className="thread-list__title">
            <h1>Inbox</h1>
            <button className="button button--primary button--small" onClick={() => setComposeOpen(true)}><Send size={14} /> Compose</button>
            <div className="thread-list__meta">
              <span>{visible.length} conversations</span>
              {state.threads.some((thread) => thread.unread) && (
                <button className="text-link" onClick={actions.markAllRead}>Mark all read</button>
              )}
            </div>
          </div>
          <div className="filter-row">
            {filters.map((item) => (
              <button
                key={item.id}
                className={`filter-chip${state.filter === item.id ? ' is-active' : ''}`}
                onClick={() => actions.setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="thread-list__items">
          {visible.length === 0 && <EmptyState title="No conversations found" detail="Try a different search or filter." />}
          {visible.map((thread) => {
            const contact = getContact(thread.participants[0] ?? '')
            const displaySender = senderName(thread.participants[0] ?? '')
            return (
              <button
                key={thread.id}
                className={`thread-row${selected?.id === thread.id ? ' is-selected' : ''}${thread.unread ? ' is-unread' : ''}`}
                onClick={() => actions.selectThread(thread.id)}
              >
                <Avatar name={displaySender} color={contact?.color ?? '#64748b'} size="md" />
                <div className="thread-row__body">
                  <div className="thread-row__top">
                    <strong>{displaySender}</strong>
                    <span>{timeAgo(thread.updatedAt)}</span>
                  </div>
                  <div className="thread-row__subject">
                    {thread.subject}
                    {thread.starred && <Star size={12} className="thread-row__star" fill="currentColor" />}
                  </div>
                  <p>{thread.snippet}</p>
                  <div className="thread-row__tags">
                    {thread.needsReply && <span className="row-tag row-tag--reply"><Clock size={11} /> Needs reply</span>}
                    {thread.messages.some((message) => message.attachments?.length) && (
                      <span className="row-tag"><Paperclip size={11} /> Attachment</span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="thread-detail">
        {!selected ? (
          <EmptyState title="Select a conversation" detail="Choose a thread on the left to read it here." />
        ) : (
          <>
            <div className="thread-detail__header">
              <div>
                <h2>{selected.subject}</h2>
                <p>
                  {selected.participants.map((id) => senderName(id)).join(', ')} · {selected.messages.length} messages
                </p>
              </div>
              <div className="thread-detail__tools">
                <button
                  className="icon-button"
                  onClick={() => actions.archiveThread(selected.id)}
                  aria-label={selected?.archived ? 'Unarchive conversation' : 'Archive conversation'}
                  title="Archive"
                >
                  {selected?.archived ? <X size={17} /> : <Archive size={17} />}
                </button>
                <button
                  className="icon-button"
                  onClick={() => actions.unarchiveThread(selected.id)}
                  aria-label={selected?.archived ? 'Archive conversation' : 'Unarchive conversation'}
                  title="Unarchive"
                  style={{ display: selected?.archived ? 'inline-block' : 'none' }}
                >
                  <X size={17} />
                </button>
                <button className="button button--soft button--small" onClick={actions.focusAssistant}>
                  <Sparkles size={15} /> Ask AI
                </button>
              </div>
            </div>

            {relatedInsights.length > 0 && (
              <button className="thread-insight-strip" onClick={() => actions.setView('intelligence')}>
                <Sparkles size={15} />
                <span>
                  <strong>{relatedInsights.length} intelligence signal{relatedInsights.length > 1 ? 's' : ''}</strong>
                  {' · '}{relatedInsights[0].title}
                </span>
                <ArrowRight size={14} />
              </button>
            )}

            <div className="thread-detail__messages">
              {selected.messages.map((message, index) => {
                const previous = selected.messages[index - 1]
                const showDay = !previous || dayLabel(previous.timestamp) !== dayLabel(message.timestamp)
                return (
                  <div key={message.id}>
                    {showDay && <div className="message-day">{dayLabel(message.timestamp)}</div>}
                    <MessageBubble message={message} />
                  </div>
                )
              })}
            </div>

            <form
              className="reply-composer"
              onSubmit={async (event) => {
                event.preventDefault()
                if (!draft.trim() || sending) return
                setSending(true)
                try {
                  const sent = await actions.sendReply(selected.id, draft)
                  if (sent) setDraft('')
                } finally {
                  setSending(false)
                }
              }}
            >
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={`Reply to ${senderName(selected.participants[0] ?? '')}...`}
                aria-label="Reply"
                rows={2}
                disabled={sending}
              />
              <div className="reply-composer__footer">
                <span>
                  {state.emailConnected
                    ? `Sends from ${state.emailAccount?.email ?? 'your mailbox'}`
                    : 'Demo reply — connect a mailbox to send for real'}
                </span>
                <button
                  className="button button--primary button--small"
                  type="submit"
                  disabled={!draft.trim() || sending}
                >
                  {sending ? 'Sending…' : 'Send'} <Send size={14} />
                </button>
              </div>
            </form>
          </>
        )}
      </div>
      {composeOpen && <ComposeDialog onClose={() => setComposeOpen(false)} />}
    </div>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const fromMe = message.from === 'me'
  const name = senderName(message.from)
  const color = senderColor(message.from)
  const contact = getContact(message.from)

  return (
    <div className={`message${fromMe ? ' message--me' : ''}`}>
      {!fromMe && <Avatar name={name} color={color} size="sm" />}
      <div className="message__content">
        <div className="message__meta">
          <strong>{name}</strong>
          {contact && <span>{contact.role}</span>}
          <span>{clockLabel(message.timestamp)}</span>
        </div>
        <div className="message__body">
          {message.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          {message.attachments?.map((attachment) => (
            <div key={attachment.name} className="attachment">
              <Paperclip size={13} />
              <span>{attachment.name}</span>
              <small>{attachment.size}</small>
            </div>
          ))}
        </div>
      </div>
      {fromMe && <Avatar name={USER.name} color={USER.color} size="sm" />}
    </div>
  )
}

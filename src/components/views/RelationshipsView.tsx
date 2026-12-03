import { useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, Clock, Sparkles, TrendingUp } from 'lucide-react'
import { contacts } from '../../data/mockData'
import { useApp } from '../../state/AppContext'
import { timeAgo } from '../../utils/format'
import { Avatar, Badge } from '../common/Primitives'

export default function RelationshipsView() {
  const { state, actions } = useApp()
  const ranked = useMemo(() => [...contacts].sort((a, b) => b.strength - a.strength), [])
  const [selectedContactId, setSelectedContactId] = useState(ranked[0]?.id ?? '')
  const selected = ranked.find((contact) => contact.id === selectedContactId) ?? ranked[0]

  const relatedThreads = state.threads.filter((thread) => thread.participants.includes(selected?.id ?? ''))
  const relatedInsights = state.insights.filter((insight) =>
    relatedThreads.some((thread) => thread.id === insight.threadId) && insight.status === 'open',
  )
  const average = Math.round(ranked.reduce((total, contact) => total + contact.strength, 0) / (ranked.length || 1))

  return (
    <div className="view view--relationships">
      <div className="view-header">
        <div>
          <p className="eyebrow">Relationship history</p>
          <h1>Relationships</h1>
          <p className="view-header__lead">
            Built automatically from conversations. No contact records to maintain.
          </p>
        </div>
      </div>

      <div className="metric-grid metric-grid--three">
        <div className="metric-card metric-card--neutral">
          <span className="metric-card__icon"><TrendingUp size={18} /></span>
          <strong>{ranked.length}</strong>
          <span>Active relationships</span>
        </div>
        <div className="metric-card metric-card--opportunity">
          <span className="metric-card__icon"><Sparkles size={18} /></span>
          <strong>{average}%</strong>
          <span>Average relationship strength</span>
        </div>
        <div className="metric-card metric-card--followup">
          <span className="metric-card__icon"><Clock size={18} /></span>
          <strong>{state.threads.filter((thread) => thread.needsReply).length}</strong>
          <span>Conversations waiting</span>
        </div>
      </div>

      <div className="relationships-grid">
        <section className="panel relationships-list">
          <div className="panel__header">
            <div>
              <h2>People and companies</h2>
              <p>Sorted by relationship strength.</p>
            </div>
          </div>
          <div className="panel__body">
            {ranked.map((contact) => (
              <button
                key={contact.id}
                className={`contact-row${contact.id === selected?.id ? ' is-selected' : ''}`}
                onClick={() => setSelectedContactId(contact.id)}
              >
                <Avatar name={contact.name} color={contact.color} size="md" />
                <div className="contact-row__info">
                  <strong>{contact.name}</strong>
                  <small>{contact.role} · {contact.company}</small>
                  <div className="strength">
                    <span style={{ width: `${contact.strength}%` }} />
                  </div>
                </div>
                <div className="contact-row__meta">
                  <span>{contact.strength}%</span>
                  <small>{timeAgo(contact.lastContact)}</small>
                </div>
              </button>
            ))}
          </div>
        </section>

        {selected && (
          <section className="panel relationship-detail">
            <div className="relationship-detail__header">
              <Avatar name={selected.name} color={selected.color} size="lg" />
              <div>
                <h2>{selected.name}</h2>
                <p>{selected.role} at {selected.company}</p>
                <a href={`mailto:${selected.email}`}>{selected.email}</a>
              </div>
              <div className="relationship-detail__strength">
                <strong>{selected.strength}%</strong>
                <span>strength</span>
              </div>
            </div>

            <div className="tag-row">
              {selected.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}
            </div>

            <div className="relationship-section">
              <h3>Open signals</h3>
              {relatedInsights.length === 0 ? (
                <p className="muted">No open signals. The relationship is healthy.</p>
              ) : (
                relatedInsights.map((insight) => (
                  <button key={insight.id} className="compact-thread" onClick={() => actions.openThread(insight.threadId)}>
                    <span className={`signal-row__dot signal-row__dot--${insight.kind}`} />
                    <span className="compact-thread__text">
                      <strong>{insight.title}</strong>
                      <small>{insight.confidence}% confidence</small>
                    </span>
                    <ArrowRight size={14} />
                  </button>
                ))
              )}
            </div>

            <div className="relationship-section">
              <h3>Conversation history</h3>
              <div className="timeline">
                {relatedThreads.length === 0 && <p className="muted">No conversations mapped yet.</p>}
                {relatedThreads
                  .slice()
                  .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
                  .map((thread) => (
                    <button key={thread.id} className="timeline__item" onClick={() => actions.openThread(thread.id)}>
                      <span className="timeline__dot" />
                      <span className="timeline__body">
                        <strong>{thread.subject}</strong>
                        <small>{thread.snippet}</small>
                        <span>{timeAgo(thread.updatedAt)} · {thread.messages.length} messages</span>
                      </span>
                      <ArrowUpRight size={14} />
                    </button>
                  ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

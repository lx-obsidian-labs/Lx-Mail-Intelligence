import { ArrowUpRight, Check, X } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import type { Insight } from '../../types'
import { timeAgo } from '../../utils/format'
import { getContact } from '../../utils/people'
import { Badge } from '../common/Primitives'

const labels: Record<Insight['kind'], string> = {
  opportunity: 'Opportunity',
  risk: 'Risk',
  followup: 'Follow-up',
}

export default function InsightCard({
  insight,
  compact = false,
}: {
  insight: Insight
  compact?: boolean
}) {
  const { state, actions } = useApp()
  const thread = state.threads.find((item) => item.id === insight.threadId)
  const contact = getContact(thread?.participants[0] ?? '')

  if (compact) {
    return (
      <button className={`signal-row signal-row--${insight.kind}`} onClick={() => actions.openThread(insight.threadId)}>
        <span className="signal-row__dot" />
        <span className="signal-row__text">
          <strong>{insight.title}</strong>
          <small>{contact?.company ?? 'Your inbox'} · {timeAgo(insight.createdAt)}</small>
        </span>
        <ArrowUpRight size={14} />
      </button>
    )
  }

  return (
    <article className={`insight-card insight-card--${insight.kind}${insight.status !== 'open' ? ' is-handled' : ''}`}>
      <div className="insight-card__top">
        <Badge tone={insight.kind}>{labels[insight.kind]}</Badge>
        <span className="insight-card__meta">{insight.confidence}% confidence · {timeAgo(insight.createdAt)}</span>
      </div>
      <h3>{insight.title}</h3>
      <p>{insight.detail}</p>
      <button className="insight-card__source" onClick={() => actions.openThread(insight.threadId)}>
        <span className="insight-card__source-label">From conversation</span>
        <strong>{thread?.subject ?? 'Linked thread'}</strong>
        {contact && <small>{contact.name} · {contact.company}</small>}
        <ArrowUpRight size={14} />
      </button>
      {insight.status === 'open' ? (
        <div className="insight-card__actions">
          <button
            className="button button--primary button--small"
            onClick={() => {
              actions.actOnInsight(insight.id)
              actions.openThread(insight.threadId)
            }}
          >
            {insight.suggestedAction} <Check size={14} />
          </button>
          <button className="button button--ghost button--small" onClick={() => actions.dismissInsight(insight.id)}>
            <X size={14} /> Dismiss
          </button>
        </div>
      ) : (
        <div className="insight-card__handled">
          <Check size={14} /> {insight.status === 'acted' ? 'Action taken' : 'Dismissed'}
        </div>
      )}
    </article>
  )
}

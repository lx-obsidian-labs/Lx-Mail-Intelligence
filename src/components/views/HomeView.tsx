import { AlertTriangle, ArrowRight, Check, Clock, Command, Sparkles, TrendingUp, X } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import InsightCard from '../intelligence/InsightCard'
import { greeting, timeAgo } from '../../utils/format'
import { getContact } from '../../utils/people'

export default function HomeView() {
  const { state, actions } = useApp()
  const open = state.insights.filter((insight) => insight.status === 'open')
  const waiting = state.threads.filter((thread) => thread.needsReply)
  const unread = state.threads.filter((thread) => thread.unread).length

  const metrics = [
    { label: 'Open opportunities', value: open.filter((item) => item.kind === 'opportunity').length, icon: TrendingUp, tone: 'opportunity' },
    { label: 'Waiting on a reply', value: waiting.length, icon: Clock, tone: 'followup' },
    { label: 'Active risks', value: open.filter((item) => item.kind === 'risk').length, icon: AlertTriangle, tone: 'risk' },
    { label: 'Unread conversations', value: unread, icon: Sparkles, tone: 'neutral' },
  ]

  return (
    <div className="view view--home">
      <div className="view-header">
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1>{greeting()}, {(state.user?.name ?? 'Alex').split(' ')[0]}</h1>
          <p className="view-header__lead">Here's what's happening with your sales. Nothing to maintain, nothing to update.</p>
        </div>
        <button className="button button--primary" onClick={actions.focusAssistant}>
          <Sparkles size={16} /> Ask intelligence
        </button>
      </div>

      {!state.quickStartDismissed && (
        <section className="quickstart">
          <span className="quickstart__icon"><Sparkles size={18} /></span>
          <div className="quickstart__text">
            <strong>Make LX yours in a few seconds</strong>
            <p>Press Ctrl K to jump anywhere, ask for grounded answers, or switch between light and dark mode from the top bar.</p>
          </div>
          <div className="quickstart__actions">
            <button className="button button--primary button--small" onClick={() => actions.setCommandOpen(true)}>
              <Command size={14} /> Open command palette
            </button>
            <button className="icon-button" onClick={actions.dismissQuickStart} aria-label="Dismiss quick start">
              <X size={15} />
            </button>
          </div>
        </section>
      )}

      <div className="metric-grid">
        {metrics.map((metric) => {
          const Icon = metric.icon
          return (
            <div key={metric.label} className={`metric-card metric-card--${metric.tone}`}>
              <span className="metric-card__icon"><Icon size={18} /></span>
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </div>
          )
        })}
      </div>

      <div className="home-grid">
        <section className="panel">
          <div className="panel__header">
            <div>
              <h2>What's happening</h2>
              <p>Learned quietly from your conversations.</p>
            </div>
            <button className="text-link" onClick={() => actions.setView('intelligence')}>View all</button>
          </div>
          <div className="panel__body insight-stack">
            {open.slice(0, 3).map((insight) => <InsightCard key={insight.id} insight={insight} />)}
          </div>
        </section>

        <div className="home-side">
          <section className="panel">
            <div className="panel__header">
              <div>
                <h2>Needs your attention</h2>
                <p>{waiting.length} conversations waiting on a reply.</p>
              </div>
            </div>
            <div className="panel__body compact-list">
              {waiting.slice(0, 5).map((thread) => {
                const contact = getContact(thread.participants[0] ?? '')
                return (
                  <button key={thread.id} className="compact-thread" onClick={() => actions.openThread(thread.id)}>
                    <span className="compact-thread__dot" />
                    <span className="compact-thread__text">
                      <strong>{thread.subject}</strong>
                      <small>{contact?.company ?? 'Inbox'} · {timeAgo(thread.updatedAt)}</small>
                    </span>
                    <ArrowRight size={14} />
                  </button>
                )
              })}
            </div>
          </section>

          <section className="panel">
            <div className="panel__header">
              <div>
                <h2>Suggested next steps</h2>
                <p>Small actions with the biggest impact.</p>
              </div>
            </div>
            <div className="panel__body next-steps">
              {open.filter((insight) => insight.kind !== 'risk').slice(0, 3).map((insight) => (
                <div key={insight.id} className="next-step">
                  <button
                    className="next-step__check"
                    aria-label={`Mark ${insight.suggestedAction} as done`}
                    onClick={() => actions.actOnInsight(insight.id)}
                  >
                    <Check size={13} />
                  </button>
                  <span>{insight.suggestedAction}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

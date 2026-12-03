import { ArrowRight, Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import { themes } from '../../data/mockData'
import { timeAgo } from '../../utils/format'
import { getContact } from '../../utils/people'

export default function ThemesView() {
  const { state, actions } = useApp()

  const relatedThreads = (keywords: string[]) =>
    state.threads.filter((thread) =>
      keywords.some((keyword) =>
        `${thread.subject} ${thread.snippet} ${thread.tags.join(' ')}`.toLowerCase().includes(keyword.toLowerCase()),
      ),
    )

  return (
    <div className="view view--themes">
      <div className="view-header">
        <div>
          <p className="eyebrow">Patterns across conversations</p>
          <h1>Themes</h1>
          <p className="view-header__lead">
            Themes are inferred from what customers actually discuss. No tags, fields or boards to maintain.
          </p>
        </div>
      </div>

      <div className="theme-grid">
        {themes.map((theme) => {
          const threads = relatedThreads(theme.keywords)
          const Trend = theme.trend === 'up' ? TrendingUp : theme.trend === 'down' ? TrendingDown : Minus
          return (
            <article key={theme.id} className="theme-card">
              <div className="theme-card__top">
                <span className={`trend trend--${theme.trend}`}><Trend size={15} /> {theme.trend === 'up' ? 'Rising' : theme.trend === 'down' ? 'Cooling' : 'Steady'}</span>
                <span className="theme-card__count">{theme.threadCount} threads</span>
              </div>
              <h2>{theme.name}</h2>
              <p>{theme.description}</p>
              <div className="keyword-row">
                {theme.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)}
              </div>
              <div className="theme-card__threads">
                {threads.slice(0, 2).map((thread) => {
                  const contact = getContact(thread.participants[0] ?? '')
                  return (
                    <button key={thread.id} onClick={() => actions.openThread(thread.id)}>
                      <span>
                        <strong>{thread.subject}</strong>
                        <small>{contact?.company} · {timeAgo(thread.updatedAt)}</small>
                      </span>
                      <ArrowRight size={13} />
                    </button>
                  )
                })}
                {threads.length === 0 && <p className="muted">No recent conversations in this theme.</p>}
              </div>
              <button
                className="button button--ghost button--small theme-card__action"
                onClick={() => {
                  actions.setSearchQuery(theme.keywords[0])
                  actions.setView('inbox')
                }}
              >
                Explore conversations <ArrowRight size={14} />
              </button>
            </article>
          )
        })}
      </div>
    </div>
  )
}

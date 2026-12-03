import { useState, type FormEvent } from 'react'
import { Check, Send, Sparkles } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import type { InsightKind } from '../../types'
import InsightCard from '../intelligence/InsightCard'

const kinds: { id: 'all' | InsightKind; label: string }[] = [
  { id: 'all', label: 'All signals' },
  { id: 'opportunity', label: 'Opportunities' },
  { id: 'risk', label: 'Risks' },
  { id: 'followup', label: 'Follow-ups' },
]

export default function IntelligenceView() {
  const { state, actions } = useApp()
  const [kind, setKind] = useState<'all' | InsightKind>('all')
  const [question, setQuestion] = useState('')

  const filtered = state.insights
    .filter((insight) => kind === 'all' || insight.kind === kind)
    .filter((insight) => (state.handledVisible ? insight.status !== 'open' : insight.status === 'open'))

  const open = state.insights.filter((insight) => insight.status === 'open')
  const handled = state.insights.filter((insight) => insight.status !== 'open')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!question.trim()) return
    actions.sendChat(question)
    setQuestion('')
    if (!state.rightRailOpen) actions.toggleRightRail()
  }

  return (
    <div className="view view--intelligence">
      <div className="view-header">
        <div>
          <p className="eyebrow">Learned from your inbox</p>
          <h1>Intelligence</h1>
          <p className="view-header__lead">
            {open.length} live signals across your conversations. Every one links back to the thread it came from.
          </p>
        </div>
        <button
          className={`button button--small ${state.handledVisible ? 'button--soft' : 'button--ghost'}`}
          onClick={actions.toggleHandledVisible}
        >
          <Check size={15} /> {state.handledVisible ? 'Showing handled' : `Handled (${handled.length})`}
        </button>
      </div>

      <form className="ask-bar" onSubmit={submit}>
        <Sparkles size={18} />
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask anything, like “which quotations are waiting on a response?”"
          aria-label="Ask intelligence"
        />
        <button className="button button--primary button--small" type="submit" disabled={!question.trim()}>
          Ask <Send size={14} />
        </button>
      </form>

      <div className="filter-row filter-row--wide">
        {kinds.map((item) => (
          <button
            key={item.id}
            className={`filter-chip${kind === item.id ? ' is-active' : ''}`}
            onClick={() => setKind(item.id)}
          >
            {item.label}
            {item.id !== 'all' && (
              <span className="filter-chip__count">
                {state.insights.filter((insight) => insight.kind === item.id && insight.status === 'open').length}
              </span>
            )}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="panel panel--empty">
          <h3>Nothing here yet</h3>
          <p>{state.handledVisible ? 'No handled signals in this category.' : 'New signals will appear as conversations evolve.'}</p>
        </div>
      ) : (
        <div className="insight-grid">
          {filtered.map((insight) => <InsightCard key={insight.id} insight={insight} />)}
        </div>
      )}

      <div className="intelligence-note">
        <Sparkles size={15} />
        <span>
          Intelligence updates in the background. It reads conversations, maps relationships and surfaces
          opportunities without a separate CRM screen.
        </span>
      </div>
    </div>
  )
}

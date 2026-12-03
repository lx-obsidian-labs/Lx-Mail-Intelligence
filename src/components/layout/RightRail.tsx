import { MessagesSquare, Sparkles, X } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import AssistantPanel from '../intelligence/AssistantPanel'
import InsightCard from '../intelligence/InsightCard'

export default function RightRail() {
  const { state, actions } = useApp()
  const openSignals = state.insights.filter((insight) => insight.status === 'open')
  const signals = openSignals.slice(0, 4)
  const tab = state.rightRailTab

  return (
    <aside className="right-rail">
      <div className="right-rail__header">
        <div className="right-rail__title">
          <Sparkles size={17} />
          <strong>Assistant</strong>
        </div>
        <button className="icon-button" onClick={actions.toggleRightRail} aria-label="Close intelligence panel">
          <X size={17} />
        </button>
      </div>

      <div className="right-rail__tabs" role="tablist" aria-label="Assistant panels">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'assistant'}
          className={`right-rail__tab${tab === 'assistant' ? ' is-active' : ''}`}
          onClick={() => actions.setRightRailTab('assistant')}
        >
          <MessagesSquare size={14} /> Chat
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'signals'}
          className={`right-rail__tab${tab === 'signals' ? ' is-active' : ''}`}
          onClick={() => actions.setRightRailTab('signals')}
        >
          Signals
          <span className="right-rail__tab-count">{openSignals.length}</span>
        </button>
      </div>

      {tab === 'assistant' ? (
        <div className="right-rail__assistant">
          <AssistantPanel />
        </div>
      ) : (
        <div className="right-rail__signals">
          <div className="section-label">
            <span>Live signals</span>
            <span className="section-label__count">{openSignals.length}</span>
          </div>
          {signals.length === 0 ? (
            <p className="right-rail__empty">No open signals right now. New ones appear as conversations evolve.</p>
          ) : (
            signals.map((insight) => <InsightCard key={insight.id} insight={insight} compact />)
          )}
          <button className="text-link" onClick={() => actions.setView('intelligence')}>
            See all intelligence →
          </button>
        </div>
      )}

      <div className="right-rail__footer">
        <span className="learning-status__dot" />
        {tab === 'assistant' ? 'Answers are grounded in your connected inbox.' : 'Live from your inbox, updated continuously.'}
      </div>
    </aside>
  )
}

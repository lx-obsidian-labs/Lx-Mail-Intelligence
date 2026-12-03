import { Sparkles, X } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import AssistantPanel from '../intelligence/AssistantPanel'
import InsightCard from '../intelligence/InsightCard'

export default function RightRail() {
  const { state, actions } = useApp()
  const signals = state.insights.filter((insight) => insight.status === 'open').slice(0, 3)

  return (
    <aside className="right-rail">
      <div className="right-rail__header">
        <div className="right-rail__title">
          <Sparkles size={17} />
          <strong>Intelligence</strong>
        </div>
        <button className="icon-button" onClick={actions.toggleRightRail} aria-label="Close intelligence panel">
          <X size={17} />
        </button>
      </div>

      <div className="right-rail__signals">
        <div className="section-label">
          <span>Live signals</span>
          <span className="section-label__count">{state.insights.filter((insight) => insight.status === 'open').length}</span>
        </div>
        {signals.map((insight) => (
          <InsightCard key={insight.id} insight={insight} compact />
        ))}
        <button className="text-link" onClick={() => actions.setView('intelligence')}>
          See all intelligence →
        </button>
      </div>

      <div className="right-rail__assistant">
        <div className="section-label"><span>Ask anything</span></div>
        <AssistantPanel />
      </div>

      <div className="right-rail__footer">
        <span className="learning-status__dot" />
        Answers are grounded in your connected inbox.
      </div>
    </aside>
  )
}

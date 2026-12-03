import { CircleHelp, Command, PanelRightClose, PanelRightOpen, Search, Sparkles } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import type { View } from '../../types'
import { USER } from '../../utils/people'
import { Avatar } from '../common/Primitives'
import ThemeToggle from '../common/ThemeToggle'

const titles: Record<View, string> = {
  home: 'Home',
  inbox: 'Inbox',
  intelligence: 'Intelligence',
  relationships: 'Relationships',
  themes: 'Themes',
  settings: 'Settings',
}

export default function TopBar() {
  const { state, actions } = useApp()

  return (
    <header className="topbar">
      <div className="topbar__crumbs">
        <span className="topbar__workspace">{state.workspaceName}</span>
        <span className="topbar__slash">/</span>
        <strong>{titles[state.activeView]}</strong>
      </div>

      <div className="topbar__search">
        <Search size={17} />
        <input
          value={state.searchQuery}
          onChange={(event) => {
            actions.setSearchQuery(event.target.value)
            if (event.target.value.trim()) actions.setView('inbox')
          }}
          placeholder="Search conversations and people"
          aria-label="Search conversations and people"
        />
        {state.searchQuery && (
          <button className="topbar__clear" onClick={() => actions.setSearchQuery('')} aria-label="Clear search">
            ×
          </button>
        )}
      </div>

      <div className="topbar__actions">
        <button className="button button--soft button--small" onClick={actions.focusAssistant}>
          <Sparkles size={16} /> Ask anything
        </button>
        <button
          className="icon-button"
          onClick={() => actions.setCommandOpen(true)}
          aria-label="Open command palette"
          title="Command palette (Ctrl K)"
        >
          <Command size={18} />
        </button>
        <ThemeToggle />
        <button
          className="icon-button"
          onClick={() => actions.setHelpOpen(true)}
          aria-label="Help and keyboard shortcuts"
          title="Help and shortcuts (?)"
        >
          <CircleHelp size={18} />
        </button>
        <button
          className="icon-button"
          onClick={actions.toggleRightRail}
          aria-label={state.rightRailOpen ? 'Hide intelligence panel' : 'Show intelligence panel'}
          title="Toggle intelligence panel"
        >
          {state.rightRailOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
        </button>
        <Avatar name={state.user?.name ?? USER.name} color={USER.color} size="sm" />
      </div>
    </header>
  )
}

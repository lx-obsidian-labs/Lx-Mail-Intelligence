import { ChevronLeft, ChevronRight, Command, Home, Inbox, LogOut, Menu, Settings, Sparkles, Tags, Users } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import type { View } from '../../types'
import { USER } from '../../utils/people'
import { Avatar, BrandMark } from '../common/Primitives'

const nav: { id: View; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'intelligence', label: 'Intelligence', icon: Sparkles },
  { id: 'relationships', label: 'Relationships', icon: Users },
  { id: 'themes', label: 'Themes', icon: Tags },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  const { state, actions } = useApp()
  const openInsights = state.insights.filter((insight) => insight.status === 'open').length
  const unread = state.threads.filter((thread) => thread.unread).length
  const userName = state.user?.name ?? USER.name
  const userEmail = state.user?.email ?? USER.email

  const counts: Partial<Record<View, number>> = {
    inbox: unread,
    intelligence: openInsights,
  }

  return (
    <aside className={`sidebar${state.sidebarOpen ? '' : ' sidebar--collapsed'}`}>
      <div className="sidebar__brand">
        <BrandMark small />
        {state.sidebarOpen && <span className="sidebar__brand-name">LX Intelligence</span>}
        <button
          className="icon-button sidebar__collapse"
          onClick={actions.toggleSidebar}
          aria-label={state.sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {state.sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {state.sidebarOpen && (
        <div className="workspace-chip">
          <span className="workspace-chip__label">Workspace</span>
          <strong>{state.workspaceName}</strong>
          <span className="workspace-chip__meta">
            {state.emailConnected ? '1 mailbox connected' : `${state.threads.length} conversations mapped`}
          </span>
        </div>
      )}

      <nav className="sidebar__nav" aria-label="Main navigation">
        {!state.sidebarOpen && (
          <button className="sidebar__mobile-toggle" onClick={actions.toggleSidebar} aria-label="Open navigation">
            <Menu size={18} />
          </button>
        )}
        {nav.map((item) => {
          const Icon = item.icon
          const count = counts[item.id] ?? 0
          return (
            <button
              key={item.id}
              className={`nav-item${state.activeView === item.id ? ' is-active' : ''}`}
              onClick={() => actions.setView(item.id)}
              title={item.label}
            >
              <Icon size={18} />
              {state.sidebarOpen && <span>{item.label}</span>}
              {state.sidebarOpen && count > 0 && <span className="nav-item__count">{count}</span>}
            </button>
          )
        })}
      </nav>

      {state.sidebarOpen && (
        <div className="sidebar__footer">
          <button className="sidebar__command" onClick={() => actions.setCommandOpen(true)}>
            <Command size={14} />
            <span>Command menu</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="learning-status">
            <span className="learning-status__dot" />
            <div>
              <strong>Intelligence is on</strong>
              <small>{state.threads.length} conversations mapped</small>
            </div>
          </div>
          <div className="sidebar__user">
            <Avatar name={userName} color={USER.color} size="sm" />
            <div className="sidebar__user-text">
              <strong>{userName}</strong>
              <small>{userEmail}</small>
            </div>
            <button className="icon-button" onClick={actions.signOut} aria-label="Sign out" title="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      )}
    </aside>
  )
}

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  CircleHelp,
  Home,
  Inbox,
  LogOut,
  Mail,
  Moon,
  PanelRight,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Tags,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import { getContact } from '../../utils/people'

interface PaletteItem {
  id: string
  label: string
  group: string
  hint?: string
  icon: LucideIcon
  run: () => void
}

export default function CommandPalette() {
  const { state, actions } = useApp()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const items = useMemo<PaletteItem[]>(() => {
    const navigation: PaletteItem[] = [
      { id: 'nav-home', label: 'Go to Home', group: 'Navigate', icon: Home, run: () => actions.setView('home') },
      { id: 'nav-inbox', label: 'Go to Inbox', group: 'Navigate', icon: Inbox, run: () => actions.setView('inbox') },
      { id: 'nav-intelligence', label: 'Go to Intelligence', group: 'Navigate', icon: Sparkles, run: () => actions.setView('intelligence') },
      { id: 'nav-relationships', label: 'Go to Relationships', group: 'Navigate', icon: Users, run: () => actions.setView('relationships') },
      { id: 'nav-themes', label: 'Go to Themes', group: 'Navigate', icon: Tags, run: () => actions.setView('themes') },
    ]

    const commands: PaletteItem[] = [
      {
        id: 'toggle-theme',
        label: state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
        group: 'Actions',
        icon: state.theme === 'dark' ? Sun : Moon,
        run: actions.toggleTheme,
      },
      {
        id: 'toggle-rail',
        label: state.rightRailOpen ? 'Hide intelligence panel' : 'Show intelligence panel',
        group: 'Actions',
        icon: PanelRight,
        run: actions.toggleRightRail,
      },
      {
        id: 'toggle-sidebar',
        label: state.sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar',
        group: 'Actions',
        icon: PanelRight,
        run: actions.toggleSidebar,
      },
      { id: 'help', label: 'Keyboard shortcuts and tips', group: 'Actions', icon: CircleHelp, run: () => actions.setHelpOpen(true) },
      { id: 'reset', label: 'Restore demo data', group: 'Actions', icon: RotateCcw, run: actions.resetDemo },
      { id: 'sign-out', label: 'Sign out', group: 'Actions', icon: LogOut, run: actions.signOut },
    ]

    const conversations: PaletteItem[] = state.threads.map((thread) => {
      const contact = getContact(thread.participants[0] ?? '')
      return {
        id: `thread-${thread.id}`,
        label: thread.subject,
        group: 'Conversations',
        hint: contact ? `${contact.name} · ${contact.company}` : undefined,
        icon: Mail,
        run: () => actions.openThread(thread.id),
      }
    })

    const all = [...navigation, ...commands, ...conversations]
    const normalized = query.trim().toLowerCase()
    if (!normalized) return all.slice(0, 14)
    return all
      .filter((item) => `${item.label} ${item.group} ${item.hint ?? ''}`.toLowerCase().includes(normalized))
      .slice(0, 14)
  }, [actions, query, state.theme, state.rightRailOpen, state.sidebarOpen, state.threads])

  const safeIndex = Math.min(activeIndex, Math.max(0, items.length - 1))

  const runItem = (item: PaletteItem) => {
    item.run()
    actions.setCommandOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (items.length === 0 ? 0 : (index + 1) % items.length))
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => (items.length === 0 ? 0 : (index - 1 + items.length) % items.length))
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const item = items[safeIndex]
      if (item) runItem(item)
    }
  }

  let lastGroup = ''

  return (
    <div className="modal-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget) actions.setCommandOpen(false)
    }}>
      <div className="command" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="command__search">
          <Search size={17} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="Search conversations, views and actions..."
            aria-label="Search commands"
          />
          <kbd>Esc</kbd>
        </div>
        <div className="command__list">
          {items.length === 0 && (
            <p className="command__empty">No matches. Try a contact, subject or action.</p>
          )}
          {items.map((item, index) => {
            const Icon = item.icon
            const showGroup = item.group !== lastGroup
            lastGroup = item.group
            return (
              <div key={item.id}>
                {showGroup && <p className="command__group">{item.group}</p>}
                <button
                  className={`command__item${index === safeIndex ? ' is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => runItem(item)}
                >
                  <span className="command__icon"><Icon size={15} /></span>
                  <span className="command__label">
                    <strong>{item.label}</strong>
                    {item.hint && <small>{item.hint}</small>}
                  </span>
                  {index === safeIndex && <kbd>↵</kbd>}
                </button>
              </div>
            )
          })}
        </div>
        <div className="command__footer">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd>↵</kbd> select</span>
          <span>Grounded in your inbox</span>
        </div>
      </div>
    </div>
  )
}

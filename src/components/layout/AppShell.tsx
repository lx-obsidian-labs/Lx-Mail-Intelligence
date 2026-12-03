import { useEffect } from 'react'
import { useApp } from '../../state/AppContext'
import CommandPalette from '../common/CommandPalette'
import HelpDialog from '../common/HelpDialog'
import ToastViewport from '../common/ToastViewport'
import HomeView from '../views/HomeView'
import InboxView from '../views/InboxView'
import IntelligenceView from '../views/IntelligenceView'
import RelationshipsView from '../views/RelationshipsView'
import ThemesView from '../views/ThemesView'
import SettingsView from '../settings/SettingsView'
import RightRail from './RightRail'
import Sidebar from './Sidebar'
import TopBar from './TopBar'

export default function AppShell() {
  const { state, actions } = useApp()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        actions.setCommandOpen(true)
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault()
        actions.toggleSidebar()
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'j') {
        event.preventDefault()
        actions.toggleRightRail()
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'l') {
        event.preventDefault()
        actions.toggleTheme()
        return
      }
      if (event.key === 'Escape') {
        actions.setCommandOpen(false)
        actions.setHelpOpen(false)
        return
      }
      if (event.key === '?' && !isTyping) {
        event.preventDefault()
        actions.setHelpOpen(true)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actions])

  const views = {
    home: <HomeView />,
    inbox: <InboxView />,
    intelligence: <IntelligenceView />,
    relationships: <RelationshipsView />,
    themes: <ThemesView />,
    settings: <SettingsView />,
  }

  return (
    <>
      <div className="workspace-shell">
        <Sidebar />
        <div className="workspace-main">
          <TopBar />
          <div className="workspace-body">
            <main className="view-content">{views[state.activeView]}</main>
            {state.rightRailOpen && <RightRail />}
          </div>
        </div>
      </div>
      {state.commandOpen && <CommandPalette />}
      {state.helpOpen && <HelpDialog />}
      <ToastViewport />
    </>
  )
}

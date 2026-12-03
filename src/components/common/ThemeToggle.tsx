import { Moon, Sun } from 'lucide-react'
import { useApp } from '../../state/AppContext'

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { state, actions } = useApp()
  const next = state.theme === 'dark' ? 'light' : 'dark'

  return (
    <button
      className={`icon-button theme-toggle ${className}`.trim()}
      onClick={actions.toggleTheme}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
    >
      {state.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}

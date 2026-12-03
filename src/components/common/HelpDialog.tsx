import { X } from 'lucide-react'
import { useApp } from '../../state/AppContext'

const shortcuts = [
  { keys: ['Ctrl', 'K'], label: 'Open the command palette' },
  { keys: ['Ctrl', 'B'], label: 'Collapse or expand the sidebar' },
  { keys: ['Ctrl', 'J'], label: 'Show or hide the intelligence panel' },
  { keys: ['Ctrl', 'Shift', 'L'], label: 'Toggle light and dark mode' },
  { keys: ['?'], label: 'Open this help panel' },
  { keys: ['Esc'], label: 'Close a dialog or panel' },
]

export default function HelpDialog() {
  const { actions } = useApp()

  return (
    <div className="modal-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget) actions.setHelpOpen(false)
    }}>
      <div className="help-dialog" role="dialog" aria-modal="true" aria-label="Help and keyboard shortcuts">
        <div className="help-dialog__header">
          <div>
            <p className="eyebrow">Quick help</p>
            <h2>Work faster with LX</h2>
          </div>
          <button className="icon-button" onClick={() => actions.setHelpOpen(false)} aria-label="Close help">
            <X size={17} />
          </button>
        </div>

        <p className="help-dialog__lead">
          The inbox stays familiar. Intelligence stays in the background. These shortcuts keep both within reach.
        </p>

        <div className="shortcut-list">
          {shortcuts.map((shortcut) => (
            <div key={shortcut.label} className="shortcut-row">
              <span>{shortcut.label}</span>
              <span className="shortcut-row__keys">
                {shortcut.keys.map((key) => <kbd key={key}>{key}</kbd>)}
              </span>
            </div>
          ))}
        </div>

        <div className="help-dialog__tips">
          <div>
            <strong>Ask from anywhere</strong>
            <p>The Ask panel answers only from conversations in this workspace and links every answer to its source thread.</p>
          </div>
          <div>
            <strong>Act in one click</strong>
            <p>Mark a signal done or dismiss it. If you change your mind, use Undo in the confirmation toast.</p>
          </div>
        </div>

        <div className="help-dialog__footer">
          <button className="button button--ghost button--small" onClick={() => actions.setHelpOpen(false)}>
            Close
          </button>
          <button className="button button--primary button--small" onClick={() => actions.setCommandOpen(true)}>
            Open command palette
          </button>
        </div>
      </div>
    </div>
  )
}

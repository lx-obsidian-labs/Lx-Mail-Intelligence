import { Check, Info, X } from 'lucide-react'
import { useApp } from '../../state/AppContext'

export default function ToastViewport() {
  const { state, actions } = useApp()
  if (state.toasts.length === 0) return null

  return (
    <div className="toast-viewport" aria-live="polite">
      {state.toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.tone}`}>
          <span className="toast__icon">
            {toast.tone === 'success' ? <Check size={14} /> : <Info size={14} />}
          </span>
          <span className="toast__message">{toast.message}</span>
          {toast.actionLabel && toast.action && (
            <button
              className="toast__action"
              onClick={() => {
                toast.action?.()
                actions.dismissToast(toast.id)
              }}
            >
              {toast.actionLabel}
            </button>
          )}
          <button className="toast__close" onClick={() => actions.dismissToast(toast.id)} aria-label="Dismiss notification">
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight, Send, Sparkles } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import type { ChatMessage } from '../../types'

const prompts = [
  "What's happening in sales?",
  'Which quotations need replies?',
  'Show me the current risks',
]

export default function AssistantPanel() {
  const { state, actions } = useApp()
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (state.assistantFocusRequest > 0) inputRef.current?.focus()
  }, [state.assistantFocusRequest])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.trim()) return
    actions.sendChat(draft)
    setDraft('')
  }

  const threadSubject = (id: string) => state.threads.find((thread) => thread.id === id)?.subject ?? 'Conversation'

  const renderMessage = (message: ChatMessage) => (
    <div key={message.id} className={`chat-message chat-message--${message.role}`}>
      {message.role === 'assistant' && (
        <span className="chat-message__icon"><Sparkles size={13} /></span>
      )}
      <div className="chat-message__body">
        <p>{message.text}</p>
        {message.threadRefs && message.threadRefs.length > 0 && (
          <div className="chat-message__refs">
            {message.threadRefs.map((ref) => (
              <button key={ref} onClick={() => actions.openThread(ref)}>
                {threadSubject(ref)} <ArrowUpRight size={12} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="assistant">
      <div className="assistant__messages">
        {state.chat.map(renderMessage)}
      </div>
      <div className="assistant__prompts">
        {prompts.map((prompt) => (
          <button key={prompt} onClick={() => actions.sendChat(prompt)}>{prompt}</button>
        ))}
      </div>
      <form className="assistant__composer" onSubmit={submit}>
        <input
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask about your inbox..."
          aria-label="Ask about your inbox"
        />
        <button type="submit" className="icon-button icon-button--accent" aria-label="Send question" disabled={!draft.trim()}>
          <Send size={16} />
        </button>
      </form>
    </div>
  )
}

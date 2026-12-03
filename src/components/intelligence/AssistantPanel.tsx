import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight, Check, Copy, Send, Sparkles } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import type { ChatMessage } from '../../types'

const prompts = [
  "What's happening in sales?",
  'Which quotations need replies?',
  'Show me the current risks',
  'Draft a follow-up I can send',
]

export default function AssistantPanel() {
  const { state, actions } = useApp()
  const [draft, setDraft] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const messagesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (state.assistantFocusRequest > 0) inputRef.current?.focus()
  }, [state.assistantFocusRequest])

  useEffect(() => {
    const node = messagesRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [state.chat, state.assistantStatus])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.trim() || state.assistantStatus === 'thinking') return
    actions.sendChat(draft)
    setDraft('')
  }

  const copyMessage = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(message.text)
      setCopiedId(message.id)
      window.setTimeout(() => setCopiedId((current) => (current === message.id ? null : current)), 1600)
    } catch {
      return
    }
  }

  const threadSubject = (id: string) => state.threads.find((thread) => thread.id === id)?.subject ?? 'Conversation'
  const thinking = state.assistantStatus === 'thinking'

  const renderMessage = (message: ChatMessage) => {
    const paragraphs = message.text.split(/\n{2,}/).filter((p) => p.trim())
    return (
      <div key={message.id} className={`chat-message chat-message--${message.role}`}>
        {message.role === 'assistant' && (
          <span className="chat-message__icon"><Sparkles size={13} /></span>
        )}
        <div className="chat-message__body">
          <div className="chat-message__bubble">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>
                {paragraph.split('\n').map((line, lineIndex, lines) => (
                  <span key={lineIndex}>
                    {line}
                    {lineIndex < lines.length - 1 && <br />}
                  </span>
                ))}
              </p>
            ))}
          </div>
          {message.threadRefs && message.threadRefs.length > 0 && (
            <div className="chat-message__refs">
              {message.threadRefs.map((ref) => (
                <button key={ref} onClick={() => actions.openThread(ref)}>
                  {threadSubject(ref)} <ArrowUpRight size={12} />
                </button>
              ))}
            </div>
          )}
          {message.role === 'assistant' && (
            <div className="chat-message__meta">
              {message.status && (
                <span className={`chat-message__badge chat-message__badge--${message.status}`}>
                  {message.status === 'live' ? 'Live AI' : 'Local intelligence'}
                </span>
              )}
              <button
                type="button"
                className="chat-message__copy"
                onClick={() => copyMessage(message)}
                aria-label="Copy answer"
              >
                {copiedId === message.id ? <Check size={12} /> : <Copy size={12} />}
                {copiedId === message.id ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="assistant">
      <div className="assistant__messages" ref={messagesRef}>
        {state.chat.length === 0 && (
          <div className="assistant-empty">
            <span className="assistant-empty__mark"><Sparkles size={18} /></span>
            <h3>Ask about anything in your inbox</h3>
            <p>
              Grounded in your conversations, relationships and live signals. Nothing leaves
              your workspace except the context needed for an answer.
            </p>
            <div className="assistant-empty__suggestions">
              {prompts.slice(0, 3).map((prompt) => (
                <button key={prompt} onClick={() => actions.sendChat(prompt)}>
                  {prompt} <ArrowUpRight size={12} />
                </button>
              ))}
            </div>
          </div>
        )}
        {state.chat.map(renderMessage)}
        {thinking && (
          <div className="chat-message chat-message--assistant">
            <span className="chat-message__icon"><Sparkles size={13} /></span>
            <div className="chat-message__body">
              <div className="chat-message__bubble">
                <p className="chat-thinking"><span /><span /><span /></p>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="assistant__prompts">
        {prompts.map((prompt) => (
          <button key={prompt} onClick={() => actions.sendChat(prompt)} disabled={thinking}>
            {prompt}
          </button>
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
        <button
          type="submit"
          className="icon-button icon-button--accent"
          aria-label="Send question"
          disabled={!draft.trim() || thinking}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  )
}

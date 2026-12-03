import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { insights as seedInsights, threads as seedThreads } from '../data/mockData'
import type {
  ChatMessage,
  EmailAccount,
  EmailConfig,
  FolderFilter,
  Insight,
  OnboardingStep,
  ThemeMode,
  Thread,
  Toast,
  View,
} from '../types'
import { getAiResponse } from '../utils/ai'
import { invoke } from '@tauri-apps/api/core'

type Stage = 'login' | 'onboarding' | 'workspace'

interface AppState {
  stage: Stage
  onboardingStep: OnboardingStep
  workspaceName: string
  activeView: View
  selectedThreadId: string | null
  filter: FolderFilter
  searchQuery: string
  threads: Thread[]
  insights: Insight[]
  chat: ChatMessage[]
  rightRailOpen: boolean
  sidebarOpen: boolean
  handledVisible: boolean
  theme: ThemeMode
  commandOpen: boolean
  helpOpen: boolean
  quickStartDismissed: boolean
  toasts: Toast[]
  assistantFocusRequest: number
  // Email (SMTP / IMAP)
  emailAccount: EmailAccount | null
  emailConnected: boolean
  emailConfig: EmailConfig | null
}

interface AppActions {
  signIn: () => void
  startDemo: () => void
  setOnboardingStep: (step: OnboardingStep) => void
  completeOnboarding: (workspaceName: string, emailProvider?: string) => void
  signOut: () => void
  setView: (view: View) => void
  openThread: (id: string) => void
  selectThread: (id: string) => void
  setFilter: (filter: FolderFilter) => void
  setSearchQuery: (query: string) => void
  toggleStar: (id: string) => void
  markAllRead: () => void
  archiveThread: (id: string) => void
  unarchiveThread: (id: string) => void
  focusAssistant: () => void
  sendReply: (id: string, body: string) => void
  connectEmail: (account: EmailAccount) => void
  sendEmailViaSmtp: (to: string, subject: string, body: string) => Promise<boolean>
  fetchEmails: (limit?: number) => void
  disconnectEmail: () => void
  actOnInsight: (id: string) => void
  dismissInsight: (id: string) => void
  sendChat: (text: string) => void
  toggleRightRail: () => void
  toggleSidebar: () => void
  toggleHandledVisible: () => void
  toggleTheme: () => void
  setCommandOpen: (open: boolean) => void
  setHelpOpen: (open: boolean) => void
  dismissQuickStart: () => void
  dismissToast: (id: string) => void
  resetDemo: () => void
}

interface AppContextValue {
  state: AppState
  actions: AppActions
}

const validStages: Stage[] = ['login', 'onboarding', 'workspace']
const validViews: View[] = ['home', 'inbox', 'intelligence', 'relationships', 'themes', 'settings']

const readStage = (): Stage => {
  try {
    const preview = new URLSearchParams(window.location.search).get('preview')
    if (preview === 'workspace' || preview === 'onboarding' || preview === 'login') return preview
    const stored = localStorage.getItem('lx-stage') as Stage | null
    if (stored && validStages.includes(stored)) return stored
    const session = sessionStorage.getItem('lx-stage') as Stage | null
    return (session && validStages.includes(session)) ? session : 'login'
  } catch {
    return 'login'
  }
}

const readView = (): View => {
  try {
    const view = new URLSearchParams(window.location.search).get('view') as View | null
    return view && validViews.includes(view) ? view : 'home'
  } catch {
    return 'home'
  }
}

const readTheme = (): ThemeMode => {
  try {
    const stored = localStorage.getItem('lx-theme')
    if (stored === 'light' || stored === 'dark') return stored
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

const readQuickStart = (): boolean => {
  try {
    return localStorage.getItem('lx-quickstart-dismissed') === '1'
  } catch {
    return false
  }
}

const initialChat: ChatMessage[] = []

const DEMO_STORAGE_KEY = 'lx-demo-state-v2'

const readDemoState = () => {
  return { threads: [], insights: [], chat: [] }
}

const AppContext = createContext<AppContextValue | null>(null)

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [stage, setStage] = useState<Stage>(readStage)
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>('workspace')
  const [workspaceName, setWorkspaceName] = useState('Acid Labs')
  const [activeView, setActiveView] = useState<View>(readView)
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>('t1')
  const [filter, setFilter] = useState<FolderFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [initialDemo] = useState(readDemoState)
  const [threads, setThreads] = useState<Thread[]>(initialDemo.threads)
  const [insights, setInsights] = useState<Insight[]>(initialDemo.insights)
  const [chat, setChat] = useState<ChatMessage[]>(initialDemo.chat)
  const [rightRailOpen, setRightRailOpen] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [handledVisible, setHandledVisible] = useState(false)
  const [theme, setTheme] = useState<ThemeMode>(readTheme)
  const [commandOpen, setCommandOpenState] = useState(false)
  const [helpOpen, setHelpOpenState] = useState(false)
  const [quickStartDismissed, setQuickStartDismissed] = useState(readQuickStart)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [assistantFocusRequest, setAssistantFocusRequest] = useState(0)
  const [emailAccount, setEmailAccount] = useState<EmailAccount | null>(null)
  const [emailConnected, setEmailConnected] = useState(false)
  const [emailConfig, setEmailConfig] = useState<EmailConfig | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem('lx-stage', stage)
    } catch {
      return
    }
  }, [stage])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('lx-theme', theme)
    } catch {
      return
    }
  }, [theme])

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({ threads, insights, chat }))
    } catch {
      return
    }
  }, [threads, insights, chat])

  const dismissToast = (id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }

  const pushToast = (
    message: string,
    tone: Toast['tone'] = 'success',
    actionLabel?: string,
    action?: () => void,
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((current) => [...current.slice(-2), { id, message, tone, actionLabel, action }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 5200)
  }

  const setCommandOpen = (open: boolean) => {
    setCommandOpenState(open)
    if (open) setHelpOpenState(false)
  }

  const setHelpOpen = (open: boolean) => {
    setHelpOpenState(open)
    if (open) setCommandOpenState(false)
  }

  const selectThread = (id: string) => {
    setSelectedThreadId(id)
    setThreads((current) =>
      current.map((thread) => (thread.id === id ? { ...thread, unread: false } : thread)),
    )
  }

  const openThread = (id: string) => {
    selectThread(id)
    setActiveView('inbox')
    setFilter('all')
    setCommandOpenState(false)
  }

  const sendReply = (id: string, body: string) => {
    const text = body.trim()
    if (!text) return
    const timestamp = new Date().toISOString()
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id
          ? {
              ...thread,
              unread: false,
              needsReply: false,
              updatedAt: timestamp,
              snippet: text,
              messages: [
                ...thread.messages,
                {
                  id: `m-${Date.now()}`,
                  threadId: id,
                  from: 'me',
                  timestamp,
                  body: [text],
                },
              ],
            }
          : thread,
      ),
    )
    pushToast('Reply added to the conversation', 'success')
  }

  // ---- Email (SMTP / IMAP) actions ----
  // Passwords are never handled here. They live in Cloudflare Secrets and are
  // used by the email-relay Worker. This layer only stores connection metadata.

  const connectEmail = async (account: EmailAccount) => {
    try {
      const result = await invoke<{ success: boolean; smtp: boolean; imap: boolean }>(
        'test_email_connection',
        { account },
      )
      if (result.success) {
        setEmailAccount(account)
        setEmailConnected(true)
        setEmailConfig({
          smtpHost: account.smtpHost,
          smtpPort: account.smtpPort,
          smtpSecure: account.smtpSecure,
          smtpUser: account.email,
          imapHost: account.imapHost,
          imapPort: account.imapPort,
          imapSecure: account.imapSecure,
          imapUser: account.email,
        })
        pushToast('Mailbox connected', 'success')
      } else {
        pushToast('Could not reach mail server', 'info')
      }
    } catch {
      pushToast('Connection test failed', 'info')
    }
  }

  const sendEmailViaSmtp = async (
    to: string,
    subject: string,
    body: string,
  ): Promise<boolean> => {
    if (!emailAccount || !emailConnected) return false
    try {
      const result = await invoke<{ success: boolean; messageId?: string; error?: string }>(
        'send_email',
        {
          email: emailAccount.email,
          to,
          subject,
          body,
          smtpHost: emailAccount.smtpHost,
          smtpPort: emailAccount.smtpPort,
          smtpSecure: emailAccount.smtpSecure,
        },
      )
      if (result.success) {
        pushToast('Email sent', 'success')
        return true
      }
      pushToast(result.error ?? 'Failed to send email', 'info')
      return false
    } catch {
      pushToast('Failed to send email', 'info')
      return false
    }
  }

  const fetchEmails = async (limit = 50) => {
    if (!emailAccount || !emailConnected) return
    try {
      const jsonText = await invoke<string>('fetch_emails', {
        email: emailAccount.email,
        imap_host: emailAccount.imapHost,
        imap_port: emailAccount.imapPort,
        imap_secure: emailAccount.imapSecure,
        limit,
      })
      const data = JSON.parse(jsonText)
      if (data.success && data.messages) {
        pushToast(`Fetched ${data.messages.length} messages`, 'success')
        return data.messages
      }
    } catch {
      pushToast('Failed to fetch messages', 'info')
    }
  }

  const disconnectEmail = () => {
    setEmailAccount(null)
    setEmailConnected(false)
    setEmailConfig(null)
    pushToast('Mailbox disconnected', 'info')
  }


  const sendChat = async (text: string) => {
    const query = text.trim()
    if (!query) return
    setChat((current) => [...current, { id: `u-${Date.now()}`, role: 'user', text: query }])

    try {
      const threadContext = threads
        .map((t) => `• ${t.subject} — ${t.participants.join(', ')} (${t.snippet})`)
        .join('\n')

      const response = await getAiResponse(
        [{ id: `u-${Date.now()}`, role: 'user' as const, text: query }],
        threadContext,
      )

      setChat((current) => [
        ...current,
        { id: `a-${Date.now()}`, role: 'assistant', text: response, threadRefs: [] },
      ])
    } catch {
      setChat((current) => [
        ...current,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: 'Sorry, I could not process your request. Please try again later.',
          threadRefs: [],
        },
      ])
    }
  }

  const actOnInsight = (id: string) => {
    const target = insights.find((insight) => insight.id === id)
    if (!target) return
    const previous = target.status
    setInsights((current) =>
      current.map((insight) =>
        insight.id === id ? { ...insight, status: 'acted' as const } : insight,
      ),
    )
    pushToast(`"${target.title}" marked done`, 'success', 'Undo', () => {
      setInsights((current) =>
        current.map((insight) =>
          insight.id === id ? { ...insight, status: previous } : insight,
        ),
      )
    })
  }

  const dismissInsight = (id: string) => {
    const target = insights.find((insight) => insight.id === id)
    if (!target) return
    const previous = target.status
    setInsights((current) =>
      current.map((insight) =>
        insight.id === id ? { ...insight, status: 'dismissed' as const } : insight,
      ),
    )
    pushToast('Signal dismissed', 'info', 'Undo', () => {
      setInsights((current) =>
        current.map((insight) =>
          insight.id === id ? { ...insight, status: previous } : insight,
        ),
      )
    })
  }

  const markAllRead = () => {
    const unreadIds = threads.filter((thread) => thread.unread).map((thread) => thread.id)
    if (unreadIds.length === 0) return
    setThreads((current) =>
      current.map((thread) => (thread.unread ? { ...thread, unread: false } : thread)),
    )
    pushToast(`${unreadIds.length} conversations marked as read`, 'success', 'Undo', () => {
      setThreads((current) =>
        current.map((thread) =>
          unreadIds.includes(thread.id) ? { ...thread, unread: true } : thread,
        ),
      )
    })
  }

  const archiveThread = (id: string) => {
    const target = threads.find((thread) => thread.id === id)
    if (!target || target.archived) return
    const affectedInsights = insights
      .filter((insight) => insight.threadId === id && insight.status === 'open')
      .map((insight) => ({ id: insight.id, status: insight.status }))
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id
          ? { ...thread, archived: true, unread: false, needsReply: false }
          : thread,
      ),
    )
    setInsights((current) =>
      current.map((insight) =>
        insight.threadId === id && insight.status === 'open'
          ? { ...insight, status: 'dismissed' as const }
          : insight,
      ),
    )
    pushToast('Conversation archived', 'info', 'Undo', () => {
      setThreads((current) =>
        current.map((thread) =>
          thread.id === id ? { ...thread, archived: false } : thread,
        ),
      )
      setInsights((current) =>
        current.map((insight) => {
          const previous = affectedInsights.find((item) => item.id === insight.id)
          return previous ? { ...insight, status: previous.status } : insight
        }),
      )
    })
  }

  const unarchiveThread = (id: string) => {
    const target = threads.find((thread) => thread.id === id)
    if (!target || !target.archived) return
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id ? { ...thread, archived: false } : thread,
      ),
    )
    pushToast('Conversation restored to inbox', 'success', 'Undo', () => {
      setThreads((current) =>
        current.map((thread) =>
          thread.id === id ? { ...thread, archived: true } : thread,
        ),
      )
    })
  }

  const focusAssistant = () => {
    setRightRailOpen(true)
    setCommandOpenState(false)
    setHelpOpenState(false)
    setAssistantFocusRequest((request) => request + 1)
  }

  const resetDemo = () => {
    setThreads(seedThreads)
    setInsights(seedInsights)
    setChat(initialChat)
    setSelectedThreadId('t1')
    setFilter('all')
    setSearchQuery('')
    setActiveView('home')
    setHandledVisible(false)
    setCommandOpenState(false)
    pushToast('Demo data restored', 'info')
  }

  const actions: AppActions = {
    signIn: () => {
      setStage('onboarding')
      setOnboardingStep('workspace')
    },
    startDemo: () => {
      setWorkspaceName('Acid Labs')
      setStage('workspace')
      setActiveView('home')
    },
    setOnboardingStep,
    completeOnboarding: (name: string, emailProvider?: string) => {
      setWorkspaceName(name.trim() || 'Acid Labs')
      setStage('workspace')
      setActiveView(emailProvider === 'imap' ? 'settings' : 'home')
    },
    signOut: () => {
      setStage('login')
      setOnboardingStep('workspace')
      setCommandOpenState(false)
      setHelpOpenState(false)
    },
    setView: setActiveView,
    openThread,
    selectThread,
    setFilter,
    setSearchQuery,
    toggleStar: (id) =>
      setThreads((current) =>
        current.map((thread) =>
          thread.id === id ? { ...thread, starred: !thread.starred } : thread,
        ),
      ),
    markAllRead,
    archiveThread,
    unarchiveThread,
    focusAssistant,
    sendReply,
    connectEmail,
    sendEmailViaSmtp,
    fetchEmails,
    disconnectEmail,
    actOnInsight,
    dismissInsight,
    sendChat,
    toggleRightRail: () => setRightRailOpen((open) => !open),
    toggleSidebar: () => setSidebarOpen((open) => !open),
    toggleHandledVisible: () => setHandledVisible((visible) => !visible),
    toggleTheme: () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
    setCommandOpen,
    setHelpOpen,
    dismissQuickStart: () => {
      setQuickStartDismissed(true)
      try {
        localStorage.setItem('lx-quickstart-dismissed', '1')
      } catch {
        return
      }
    },
    dismissToast,
    resetDemo,
  }

  const state: AppState = {
    stage,
    onboardingStep,
    workspaceName,
    activeView,
    selectedThreadId,
    filter,
    searchQuery,
    threads,
    insights,
    chat,
    rightRailOpen,
    sidebarOpen,
    handledVisible,
    theme,
    commandOpen,
    helpOpen,
    quickStartDismissed,
    toasts,
    assistantFocusRequest,
    emailAccount,
    emailConnected,
    emailConfig,
  }

  return <AppContext.Provider value={{ state, actions }}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}



import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  contacts as seedContacts,
  insights as seedInsights,
  themes as seedThemes,
  threads as seedThreads,
} from '../data/mockData'
import type {
  AuthUser,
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
import {
  accountEmail,
  clearSession,
  displayNameForEmail,
  hasAccount,
  loadSession,
  register,
  restoreSession,
  saveSession,
  startDemoSession,
  verify,
} from '../utils/auth'
import { emailClient } from '../utils/email'
import { getContact } from '../utils/people'

type Stage = 'login' | 'onboarding' | 'workspace'

interface AppState {
  stage: Stage
  user: AuthUser | null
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
  rightRailTab: 'signals' | 'assistant'
  sidebarOpen: boolean
  handledVisible: boolean
  theme: ThemeMode
  commandOpen: boolean
  helpOpen: boolean
  quickStartDismissed: boolean
  toasts: Toast[]
  assistantFocusRequest: number
  assistantStatus: 'idle' | 'thinking' | 'live' | 'local'
  emailAccount: EmailAccount | null
  emailConnected: boolean
  emailConfig: EmailConfig | null
}

interface AppActions {
  hasAccount: () => boolean
  accountEmail: () => string
  signIn: (input: { email: string; password: string; remember: boolean }) => Promise<void>
  createAccount: (input: { name: string; email: string; password: string; remember: boolean }) => Promise<void>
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
  sendReply: (id: string, body: string) => Promise<boolean>
  connectEmail: (account: EmailAccount, password: string) => Promise<boolean>
  sendEmailViaSmtp: (to: string, subject: string, body: string, password?: string) => Promise<boolean>
  fetchEmails: (limit?: number, password?: string) => Promise<void>
  disconnectEmail: () => void
  actOnInsight: (id: string) => void
  dismissInsight: (id: string) => void
  sendChat: (text: string) => void
  toggleRightRail: () => void
  setRightRailTab: (tab: 'signals' | 'assistant') => void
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
  seed: { contacts: typeof seedContacts; themes: typeof seedThemes }
}

const DEMO_KEY = 'lx-demo-state-v3'
const WORKSPACE_KEY = 'lx-workspace'
const ONBOARD_KEY = 'lx-onboarding-complete'
const EMAIL_KEY = 'lx-email-account'

const validStages: Stage[] = ['login', 'onboarding', 'workspace']
const validViews: View[] = ['home', 'inbox', 'intelligence', 'relationships', 'themes', 'settings']

const safeJson = <T,>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

const readStage = (user: AuthUser | null): Stage => {
  try {
    const preview = new URLSearchParams(window.location.search).get('preview')
    if (preview === 'workspace' || preview === 'onboarding' || preview === 'login') return preview
    if (!user) return 'login'
    const onboarded = localStorage.getItem(ONBOARD_KEY) === '1'
    const stored = localStorage.getItem('lx-stage') as Stage | null
    if (stored && validStages.includes(stored) && stored !== 'login') return stored
    return onboarded ? 'workspace' : 'onboarding'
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

const readDemoState = (): { threads: Thread[]; insights: Insight[]; chat: ChatMessage[] } => {
  const stored = safeJson<{ threads: Thread[]; insights: Insight[]; chat: ChatMessage[] }>(DEMO_KEY)
  if (stored && Array.isArray(stored.threads) && stored.threads.length > 0) return stored
  return { threads: seedThreads, insights: seedInsights, chat: [] }
}

const AppContext = createContext<AppContextValue | null>(null)

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const session = loadSession()
  const initialUser = session?.user ?? null

  const [stage, setStage] = useState<Stage>(readStage(initialUser))
  const [user, setUser] = useState<AuthUser | null>(initialUser)
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>('workspace')
  const [workspaceName, setWorkspaceName] = useState(
    () => safeJson<{ name: string }>(WORKSPACE_KEY)?.name ?? 'Acid Labs',
  )
  const [activeView, setActiveView] = useState<View>(readView)
  const [initialDemo] = useState(readDemoState)
  const [threads, setThreads] = useState<Thread[]>(initialDemo.threads)
  const [insights, setInsights] = useState<Insight[]>(initialDemo.insights)
  const [chat, setChat] = useState<ChatMessage[]>(initialDemo.chat)
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(
    () => initialDemo.threads[0]?.id ?? null,
  )
  const [filter, setFilter] = useState<FolderFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [rightRailOpen, setRightRailOpen] = useState(true)
  const [rightRailTab, setRightRailTab] = useState<'signals' | 'assistant'>('assistant')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [handledVisible, setHandledVisible] = useState(false)
  const [theme, setTheme] = useState<ThemeMode>(readTheme)
  const [commandOpen, setCommandOpenState] = useState(false)
  const [helpOpen, setHelpOpenState] = useState(false)
  const [quickStartDismissed, setQuickStartDismissed] = useState(readQuickStart)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [assistantFocusRequest, setAssistantFocusRequest] = useState(0)
  const [assistantStatus, setAssistantStatus] = useState<'idle' | 'thinking' | 'live' | 'local'>('idle')
  const [emailAccount, setEmailAccount] = useState<EmailAccount | null>(
    () => safeJson<EmailAccount>(EMAIL_KEY),
  )
  const mailboxPasswordRef = useRef<string | null>(null)
  const [emailConnected, setEmailConnected] = useState(() => Boolean(safeJson<EmailAccount>(EMAIL_KEY)))
  const [emailConfig, setEmailConfig] = useState<EmailConfig | null>(() => {
    const acct = safeJson<EmailAccount>(EMAIL_KEY)
    if (!acct) return null
    return {
      smtpHost: acct.smtpHost,
      smtpPort: acct.smtpPort,
      smtpSecure: acct.smtpSecure,
      smtpUser: acct.smtpUser || acct.email,
      imapHost: acct.imapHost,
      imapPort: acct.imapPort,
      imapSecure: acct.imapSecure,
      imapUser: acct.imapUser || acct.email,
    }
  })

  useEffect(() => {
    let active = true
    void restoreSession().then((restored) => {
      if (!active) return
      if (restored) {
        setUser(restored)
        setStage(restored.demo ? 'workspace' : readStage(restored))
      } else if (user && !user.demo) {
        setUser(null)
        setStage('login')
      }
    }).catch(() => {
      if (active && user && !user.demo) {
        setUser(null)
        setStage('login')
      }
    })
    return () => { active = false }
    // Session restoration runs once when the app starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
      localStorage.setItem(DEMO_KEY, JSON.stringify({ threads, insights, chat }))
    } catch {
      return
    }
  }, [threads, insights, chat])

  useEffect(() => {
    try {
      localStorage.setItem(WORKSPACE_KEY, JSON.stringify({ name: workspaceName }))
    } catch {
      return
    }
  }, [workspaceName])

  useEffect(() => {
    try {
      if (emailAccount) localStorage.setItem(EMAIL_KEY, JSON.stringify(emailAccount))
      else localStorage.removeItem(EMAIL_KEY)
    } catch {
      return
    }
  }, [emailAccount])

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

  const sendReply = async (id: string, body: string): Promise<boolean> => {
    const text = body.trim()
    if (!text) return false
    const thread = threads.find((item) => item.id === id)
    if (!thread) return false

    const recipients = (
      thread.participantEmails?.filter(Boolean) ??
      thread.participants.map((participant) => getContact(participant)?.email).filter(Boolean)
    ) as string[]

    const password = mailboxPasswordRef.current
    if (emailAccount && password) {
      if (!recipients.length) {
        pushToast('No recipient address found for this conversation', 'info')
        return false
      }
      const subject = /^re:/i.test(thread.subject) ? thread.subject : `Re: ${thread.subject}`
      const result = await emailClient.sendEmail(emailAccount, password, { to: recipients, subject, body: text })
      if (!result.success) {
        pushToast(result.error ?? 'Could not send reply', 'info')
        return false
      }
      pushToast(`Reply sent to ${recipients.join(', ')}`, 'success')
    } else if (emailAccount && !password) {
      pushToast('Re-enter your mailbox password in Settings to send', 'info')
      return false
    } else {
      pushToast('Demo reply added — connect a mailbox to send for real', 'info')
    }

    const timestamp = new Date().toISOString()
    setThreads((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              unread: false,
              needsReply: false,
              updatedAt: timestamp,
              snippet: text,
              messages: [
                ...item.messages,
                {
                  id: `m-${Date.now()}`,
                  threadId: id,
                  from: 'me',
                  timestamp,
                  body: [text],
                },
              ],
            }
          : item,
      ),
    )
    return true
  }

  const connectEmail = async (account: EmailAccount, password: string): Promise<boolean> => {
    const result = await emailClient.testConnection(account, password)
    if (result.success) {
      const normalized: EmailAccount = {
        ...account,
        email: account.email || account.smtpUser || account.imapUser,
        connected: true,
        connectedAt: new Date().toISOString(),
      }
      mailboxPasswordRef.current = password
      setEmailAccount(normalized)
      setEmailConnected(true)
      setEmailConfig({
        email: normalized.email,
        smtpHost: normalized.smtpHost,
        smtpPort: normalized.smtpPort,
        smtpSecure: normalized.smtpSecure,
        smtpUser: normalized.smtpUser || normalized.email,
        imapHost: normalized.imapHost,
        imapPort: normalized.imapPort,
        imapSecure: normalized.imapSecure,
        imapUser: normalized.imapUser || normalized.email,
      })
      setThreads([])           // clear any demo / stale threads
      setSelectedThreadId(null)
      setFilter('all')
      pushToast('Mailbox connected', 'success')
      return true
    }
    pushToast(result.error ?? 'Could not reach mail server', 'info')
    return false
  }

  const sendEmailViaSmtp = async (
    to: string,
    subject: string,
    body: string,
    password?: string,
  ): Promise<boolean> => {
    if (!emailAccount) {
      pushToast('Connect a mailbox first', 'info')
      return false
    }
    const effectivePassword = password ?? mailboxPasswordRef.current ?? undefined
    if (!effectivePassword) {
      pushToast('Enter your mailbox password to send', 'info')
      return false
    }
    const result = await emailClient.sendEmail(emailAccount, effectivePassword, { to, subject, body })
    if (result.success) {
      pushToast('Email sent', 'success')
      return true
    }
    pushToast(result.error ?? 'Failed to send email', 'info')
    return false
  }

  const fetchEmails = async (limit = 20, password?: string) => {
    if (!emailAccount) {
      pushToast('Connect a mailbox first', 'info')
      return
    }
    const effectivePassword = password ?? mailboxPasswordRef.current ?? undefined
    if (!effectivePassword) {
      pushToast('Enter your mailbox password to fetch messages', 'info')
      return
    }
    try {
      const messages = await emailClient.fetchMessages(emailAccount, effectivePassword, limit)
      if (!messages.length) {
        setThreads([])
        setSelectedThreadId(null)
        setFilter('all')
        pushToast('Mailbox is empty — no messages were returned by the server', 'info')
        return
      }

      const newThreads: Thread[] = messages.map((message) => {
        const fromRaw = message.from?.trim() || 'Unknown sender'
        const fromEmail = /<([^>]+)>/.exec(fromRaw)?.[1]?.trim() ?? fromRaw
        const senderId = fromRaw
        const bodyLines = message.body ? [message.body] : []
        const threadId = 'mail-' + (message.uidValidity ?? 'mailbox') + '-' + (message.uid ?? message.id)
        return {
          id: threadId,
          subject: message.subject || '(No subject)',
          participants: [fromRaw],
          participantEmails: [fromEmail],
          unread: !(message.flags ?? []).includes('\\Seen'),
          starred: (message.flags ?? []).includes('\\Flagged'),
          needsReply: false,
          updatedAt: new Date(message.date || Date.now()).toISOString(),
          snippet: (bodyLines[0] || message.subject || 'No readable message text').slice(0, 140),
          tags: ['mailbox'],
          messages: [{
            id: 'msg-' + (message.uidValidity ?? 'mailbox') + '-' + (message.uid ?? message.id),
            threadId,
            from: senderId,
            timestamp: new Date(message.date || Date.now()).toISOString(),
            body: bodyLines,
            attachments: (message.attachments ?? []).map((attachment) => ({
              name: attachment.filename,
              size: Math.max(1, Math.round(attachment.size / 1024)) + ' KB',
              contentType: attachment.contentType,
              contentId: attachment.contentId,
              inline: attachment.inline,
            })),
          }],
        }
      })

      setThreads(newThreads)
      pushToast(`Fetched ${messages.length} messages`, 'success')
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'Failed to fetch messages', 'info')
    }
  }

  const disconnectEmail = () => {
    mailboxPasswordRef.current = null
    setEmailAccount(null)
    setEmailConnected(false)
    setEmailConfig(null)
    pushToast('Mailbox disconnected', 'info')
  }

  const sendChat = async (text: string) => {
    const query = text.trim()
    if (!query) return
    setRightRailOpen(true)
    setRightRailTab('assistant')
    setChat((current) => [...current, { id: `u-${Date.now()}`, role: 'user', text: query }])
    setAssistantStatus('thinking')

    try {
      const nameOf = (id: string) =>
        id === 'me'
          ? 'You'
          : seedContacts.find((contact) => contact.id === id)?.name ?? id
      const threadContext = [
        `User: ${user?.name ?? 'the account owner'}${user?.email ? ` <${user.email}>` : ''} (workspace: ${workspaceName})`,
        threads
          .slice(0, 20)
          .map(
            (t) =>
              `• [${t.id}] ${t.subject} — ${t.participants.map(nameOf).join(', ')}${
                t.needsReply ? ' (awaiting reply)' : ''
              }: ${t.snippet}`,
          )
          .join('\n'),
        insights
          .filter((insight) => insight.status === 'open')
          .slice(0, 10)
          .map(
            (insight) =>
              `• Insight (${insight.kind}, ${Math.round(insight.confidence * 100)}%): ${insight.title} — ${insight.detail} [thread ${insight.threadId}]`,
          )
          .join('\n'),
        seedContacts
          .slice()
          .sort((a, b) => b.strength - a.strength)
          .slice(0, 8)
          .map(
            (contact) =>
              `• Contact: ${contact.name} — ${contact.role} at ${contact.company}; relationship strength ${contact.strength}%; last contact ${contact.lastContact}; tags: ${contact.tags.join(', ') || 'none'}`,
          )
          .join('\n'),
      ]
        .filter(Boolean)
        .join('\n\n')

      const response = await getAiResponse(
        [...chat, { id: `u-${Date.now()}`, role: 'user' as const, text: query }],
        threadContext,
      )

      setChat((current) => [
        ...current,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: response.text,
          threadRefs: response.threadRefs ?? [],
          status: response.status === 'live' ? 'live' : 'local',
          model: response.model,
        },
      ])
      setAssistantStatus(response.status === 'live' ? 'live' : 'local')
    } catch {
      setChat((current) => [
        ...current,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: 'Sorry, I could not process your request. Please try again later.',
          threadRefs: [],
          status: 'local',
        },
      ])
      setAssistantStatus('local')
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
        current.map((thread) => (thread.id === id ? { ...thread, archived: false } : thread)),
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
      current.map((thread) => (thread.id === id ? { ...thread, archived: false } : thread)),
    )
    pushToast('Conversation restored to inbox', 'success', 'Undo', () => {
      setThreads((current) =>
        current.map((thread) => (thread.id === id ? { ...thread, archived: true } : thread)),
      )
    })
  }

  const focusAssistant = () => {
    setRightRailOpen(true)
    setRightRailTab('assistant')
    setCommandOpenState(false)
    setHelpOpenState(false)
    setAssistantFocusRequest((request) => request + 1)
  }

  const resetDemo = () => {
    setThreads(seedThreads)
    setInsights(seedInsights)
    setChat([])
    setSelectedThreadId(seedThreads[0]?.id ?? null)
    setFilter('all')
    setSearchQuery('')
    setActiveView('home')
    setHandledVisible(false)
    setCommandOpenState(false)
    pushToast('Demo data restored', 'info')
  }

  const actions: AppActions = {
    hasAccount,
    accountEmail,
    signIn: async ({ email, password, remember }) => {
      const authenticated = await verify(email, password)
      saveSession(authenticated, remember)
      setUser(authenticated)
      setStage(localStorage.getItem(ONBOARD_KEY) === '1' ? 'workspace' : 'onboarding')
      setOnboardingStep('workspace')
      pushToast(`Welcome back, ${authenticated.name.split(' ')[0]}`, 'success')
    },
    createAccount: async ({ name, email, password, remember }) => {
      const created = await register({ name, email, password })
      saveSession(created, remember)
      setUser(created)
      setWorkspaceName((current) => (current === 'Acid Labs' ? `${displayNameForEmail(email)} Workspace` : current))
      setStage('onboarding')
      setOnboardingStep('workspace')
      pushToast('Account created', 'success')
    },
    startDemo: () => {
      const demo = startDemoSession()
      setUser(demo)
      setWorkspaceName('Acid Labs')
      setStage('workspace')
      setActiveView('home')
      pushToast('Demo workspace ready', 'success')
    },
    setOnboardingStep,
    completeOnboarding: (name: string, emailProvider?: string) => {
      setWorkspaceName(name.trim() || 'Acid Labs')
      try {
        localStorage.setItem(ONBOARD_KEY, '1')
      } catch {
        /* ignore */
      }
      setStage('workspace')
      setActiveView(emailProvider === 'imap' ? 'settings' : 'home')
    },
    signOut: () => {
      void clearSession().catch(() => undefined)
      setUser(null)
      setStage('login')
      setOnboardingStep('workspace')
      setCommandOpenState(false)
      setHelpOpenState(false)
      pushToast('Signed out', 'info')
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
    setRightRailTab,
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
    user,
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
    rightRailTab,
    sidebarOpen,
    handledVisible,
    theme,
    commandOpen,
    helpOpen,
    quickStartDismissed,
    toasts,
    assistantFocusRequest,
    assistantStatus,
    emailAccount,
    emailConnected,
    emailConfig,
  }

  return (
    <AppContext.Provider value={{ state, actions, seed: { contacts: seedContacts, themes: seedThemes } }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}

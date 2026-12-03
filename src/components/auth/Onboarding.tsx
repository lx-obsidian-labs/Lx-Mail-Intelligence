import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Building2, Check, Database, Mail, ShieldCheck, Sparkles } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import { BrandMark } from '../common/Primitives'
import ThemeToggle from '../common/ThemeToggle'

const providers = [
  { id: 'google', name: 'Google Workspace', detail: 'Gmail and Calendar' },
  { id: 'microsoft', name: 'Microsoft 365', detail: 'Outlook and Exchange' },
  { id: 'imap', name: 'Other mailbox', detail: 'IMAP or SMTP' },
]

export default function Onboarding() {
  const { state, actions } = useApp()
  const [workspaceName, setWorkspaceName] = useState(state.workspaceName)
  const [teamSize, setTeamSize] = useState('11–50')
  const [role, setRole] = useState('Sales')
  const [provider, setProvider] = useState('google')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (state.onboardingStep !== 'learning') return
    setProgress(0)
    const timer = window.setInterval(() => {
      setProgress((value) => Math.min(100, value + 4))
    }, 90)
    return () => window.clearInterval(timer)
  }, [state.onboardingStep])

  const steps = [
    { id: 'workspace', label: 'Workspace' },
    { id: 'connect', label: 'Connect' },
    { id: 'learning', label: 'Learning' },
  ] as const

  const activeIndex = steps.findIndex((step) => step.id === state.onboardingStep)
  const tasks = [
    { label: 'Connecting mailbox', at: 20 },
    { label: 'Retrieving recent messages', at: 45 },
    { label: 'Organising conversations', at: 70 },
    { label: 'Building relationship history', at: 92 },
  ]

  return (
    <div className="onboarding-screen">
      <header className="onboarding-header">
        <div className="onboarding-header__brand">
          <BrandMark small />
          <span>LX Mail Intelligence</span>
        </div>
        <div className="onboarding-header__actions">
          <ThemeToggle />
          <button className="button button--ghost button--small" onClick={actions.signOut}>
            Sign out
          </button>
        </div>
      </header>

      <main className="onboarding-main">
        <div className="onboarding-progress">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={`onboarding-step${index === activeIndex ? ' is-active' : ''}${index < activeIndex ? ' is-done' : ''}`}
            >
              <span className="onboarding-step__dot">{index < activeIndex ? <Check size={13} /> : index + 1}</span>
              <span>{step.label}</span>
            </div>
          ))}
        </div>

        <section className="onboarding-card">
          {state.onboardingStep === 'workspace' && (
            <>
              <div className="onboarding-card__icon"><Building2 size={24} /></div>
              <h1>Set up your workspace</h1>
              <p className="onboarding-card__lead">
                This is how your team will refer to the shared intelligence layer.
              </p>
              <label className="field">
                <span>Workspace name</span>
                <input
                  value={workspaceName}
                  onChange={(event) => setWorkspaceName(event.target.value)}
                  placeholder="e.g. Acid Labs"
                />
              </label>
              <div className="field">
                <span>Team size</span>
                <div className="choice-row">
                  {['1–10', '11–50', '51–200', '200+'].map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`choice${teamSize === size ? ' is-selected' : ''}`}
                      onClick={() => setTeamSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span>What do you mainly use email for?</span>
                <div className="choice-row">
                  {['Sales', 'Operations', 'Leadership', 'Support'].map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`choice${role === item ? ' is-selected' : ''}`}
                      onClick={() => setRole(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
              <div className="onboarding-card__actions">
                <button
                  className="button button--primary"
                  onClick={() => {
                    setWorkspaceName(workspaceName.trim() || 'Acid Labs')
                    actions.setOnboardingStep('connect')
                  }}
                >
                  Continue <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}

          {state.onboardingStep === 'connect' && (
            <>
              <div className="onboarding-card__icon"><Mail size={24} /></div>
              <h1>Connect a mailbox</h1>
              <p className="onboarding-card__lead">
                LX reads conversations to build relationship history in the background.
                Your inbox itself stays exactly as it is.
              </p>
              <div className="provider-list">
                {providers.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`provider${provider === item.id ? ' is-selected' : ''}`}
                    onClick={() => setProvider(item.id)}
                  >
                    <span className="provider__icon"><Mail size={18} /></span>
                    <span className="provider__text">
                      <strong>{item.name}</strong>
                      <small>{item.detail}</small>
                    </span>
                    <span className="provider__check">{provider === item.id && <Check size={16} />}</span>
                  </button>
                ))}
              </div>
              <div className="onboarding-card__actions">
                <button
                  className="button button--ghost"
                  onClick={() => actions.setOnboardingStep('workspace')}
                >
                  <ArrowLeft size={16} /> Back
                </button>
                <button
                  className="button button--primary"
                  onClick={() => {
                    if (provider === 'imap') {
                      actions.completeOnboarding(workspaceName, provider)
                    } else {
                      actions.setOnboardingStep('learning')
                    }
                  }}
                >
                  Connect demo mailbox <ArrowRight size={16} />
                </button>
              </div>
              <p className="onboarding-card__fine">
                <ShieldCheck size={14} /> Preview mode — no real mailbox credentials are requested.
              </p>
            </>
          )}

          {state.onboardingStep === 'learning' && (
            <>
              <div className="onboarding-card__icon"><Sparkles size={24} /></div>
              <h1>Building your intelligence layer</h1>
              <p className="onboarding-card__lead">
                This happens in the background in the real product. Here it is sped up so you
                can see what the workspace will know.
              </p>
              <div className="learning-progress">
                <div className="learning-progress__bar">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <span>{progress}%</span>
              </div>
              <ul className="learning-list">
                {tasks.map((task) => (
                  <li key={task.label} className={progress >= task.at ? 'is-done' : ''}>
                    <span className="learning-list__icon">
                      {progress >= task.at ? <Check size={14} /> : <Database size={14} />}
                    </span>
                    {task.label}
                  </li>
                ))}
              </ul>
              <div className="onboarding-card__actions">
                <button
                  className="button button--primary"
                  disabled={progress < 100}
                  onClick={() => actions.completeOnboarding(workspaceName)}
                >
                  Enter workspace <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

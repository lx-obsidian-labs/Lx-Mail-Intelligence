import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import { BrandMark } from '../common/Primitives'
import ThemeToggle from '../common/ThemeToggle'

export default function LoginScreen() {
  const { actions } = useApp()
  const [mode, setMode] = useState<'signin' | 'create'>(actions.hasAccount() ? 'signin' : 'create')
  const [name, setName] = useState('')
  const [email, setEmail] = useState(actions.accountEmail() || 'alex@acidlabs.io')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (mode === 'create' && password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'create') {
        await actions.createAccount({ name, email, password, remember })
      } else {
        await actions.signIn({ email, password, remember })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-screen">
      <section className="auth-brand">
        <div className="auth-brand__top">
          <BrandMark />
          <span className="auth-brand__name">LX Mail Intelligence</span>
        </div>
        <div className="auth-brand__body">
          <p className="eyebrow eyebrow--light">By Acid Labs</p>
          <h1>A communication operating system for your business.</h1>
          <p className="auth-brand__lead">
            Your inbox stays fast. Intelligence works quietly in the background, learning
            from every conversation and surfacing what matters next.
          </p>
          <ul className="auth-brand__list">
            <li><Check size={16} /> Learns relationships automatically</li>
            <li><Check size={16} /> Surfaces opportunities without data entry</li>
            <li><Check size={16} /> Every insight links back to a real conversation</li>
          </ul>
        </div>
        <div className="auth-brand__footer">
          <span><ShieldCheck size={15} /> Your password stays on this device (PBKDF2 hash)</span>
          <span>© {new Date().getFullYear()} Acid Labs</span>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-theme"><ThemeToggle /></div>
        <div className="auth-form-card">
          <div className="auth-form-card__header">
            <h2>{mode === 'create' ? 'Create your workspace account' : 'Sign in to your workspace'}</h2>
            <p>
              {mode === 'create'
                ? 'Set up a local account to keep your workspace and mailbox connections.'
                : 'Use the account on this device to continue.'}
            </p>
          </div>

          <div className="auth-mode-toggle" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              className={mode === 'signin' ? 'is-active' : ''}
              onClick={() => setMode('signin')}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === 'create' ? 'is-active' : ''}
              onClick={() => setMode('create')}
            >
              Create account
            </button>
          </div>

          <form onSubmit={submit} className="auth-form">
            {mode === 'create' && (
              <label className="field">
                <span>Full name</span>
                <div className="input-with-icon">
                  <User size={17} />
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Alex Morgan"
                    autoComplete="name"
                    required
                  />
                </div>
              </label>
            )}

            <label className="field">
              <span>Work email</span>
              <div className="input-with-icon">
                <Mail size={17} />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  autoComplete="username"
                  required
                />
              </div>
            </label>

            <label className="field">
              <span>Password</span>
              <div className="input-with-icon">
                <Lock size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={mode === 'create' ? 'At least 8 characters' : 'Enter your password'}
                  autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="icon-button auth-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {mode === 'create' && (
              <label className="field">
                <span>Confirm password</span>
                <div className="input-with-icon">
                  <Lock size={17} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
              </label>
            )}

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              <span>Keep me signed in on this device</span>
            </label>

            {error && <p className="auth-error" role="alert">{error}</p>}

            <button type="submit" className="button button--primary button--full" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'create' ? 'Create account' : 'Sign in securely'} <ArrowRight size={17} />
            </button>
          </form>

          <div className="auth-divider"><span>or</span></div>
          <button type="button" className="button button--ghost button--full" onClick={actions.startDemo}>
            Explore the demo workspace <ArrowRight size={16} />
          </button>

          <div className="auth-note">
            <ShieldCheck size={15} />
            <span>
              Local-first account: credentials are hashed on this device. Mailbox passwords are never stored by the app.
            </span>
          </div>
        </div>
      </section>
    </div>
  )
}

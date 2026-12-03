import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, Lock, Mail, ShieldCheck } from 'lucide-react'
import { useApp } from '../../state/AppContext'
import { BrandMark } from '../common/Primitives'
import ThemeToggle from '../common/ThemeToggle'

export default function LoginScreen() {
  const { actions } = useApp()
  const [email, setEmail] = useState('alex@acidlabs.io')
  const [password, setPassword] = useState('demopassword')
  const [mfaEnabled, setMfaEnabled] = useState(false)
  const [code, setCode] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (mfaEnabled && code.trim().length < 4) return
    actions.signIn()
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
          <span><ShieldCheck size={15} /> Secure, tenant-isolated workspace</span>
          <span>© {new Date().getFullYear()} Acid Labs</span>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-theme"><ThemeToggle /></div>
        <div className="auth-form-card">
          <div className="auth-form-card__header">
            <h2>Sign in to your workspace</h2>
            <p>Use your work email to continue securely.</p>
          </div>

          <form onSubmit={submit}>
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
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </div>
            </label>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={mfaEnabled}
                onChange={(event) => setMfaEnabled(event.target.checked)}
              />
              <span>Use two-factor authentication</span>
            </label>

            {mfaEnabled && (
              <label className="field">
                <span>Verification code</span>
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="6-digit code"
                  inputMode="numeric"
                  required
                />
              </label>
            )}

            <button type="submit" className="button button--primary button--full">
              Sign in securely <ArrowRight size={17} />
            </button>
          </form>

          <div className="auth-divider"><span>or</span></div>
          <button type="button" className="button button--ghost button--full" onClick={actions.startDemo}>
            Explore the demo workspace <ArrowRight size={16} />
          </button>

          <div className="auth-note">
            <ShieldCheck size={15} />
            <span>Demo preview — any email and password will work. No credentials are sent anywhere.</span>
          </div>
        </div>
      </section>
    </div>
  )
}

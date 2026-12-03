import type { ReactNode } from 'react'

export const BrandMark = ({ small = false }: { small?: boolean }) => (
  <div className={`brand-mark${small ? ' brand-mark--small' : ''}`} aria-hidden="true">
    <span>L</span>
    <span>X</span>
  </div>
)

export const Avatar = ({
  name,
  color,
  size = 'md',
}: {
  name: string
  color: string
  size?: 'sm' | 'md' | 'lg'
}) => (
  <span
    className={`avatar avatar--${size}`}
    style={{ backgroundColor: color }}
    title={name}
    aria-label={name}
  >
    {name
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()}
  </span>
)

export const Badge = ({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'opportunity' | 'risk' | 'followup' | 'neutral' | 'connected' | 'info' }) => (
  <span className={`badge badge--${tone}`}>{children}</span>
)

export const EmptyState = ({ title, detail }: { title: string; detail: string }) => (
  <div className="empty-state">
    <div className="empty-state__icon">—</div>
    <h3>{title}</h3>
    <p>{detail}</p>
  </div>
)

// ============================================================================
// Form primitives (used by SettingsView)
// ============================================================================

export const Button = ({
  children,
  type = 'button',
  variant = 'default',
  disabled,
  onClick,
}: {
  children?: React.ReactNode
  type?: 'button' | 'submit' | 'reset'
  variant?: 'default' | 'primary' | 'soft' | 'ghost' | 'outline'
  disabled?: boolean
  onClick?: () => void
}) => (
  <button
    type={type}
    disabled={disabled}
    onClick={onClick}
    className={`button button--${variant}${disabled ? ' button--disabled' : ''}`}
  >
    {children}
  </button>
)

export const Input = ({
  id,
  type = 'text',
  value,
  onChange,
  placeholder,
}: {
  id?: string
  type?: string
  value?: string
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
  placeholder?: string
}) => (
  <input
    id={id}
    type={type}
    value={value ?? ''}
    onChange={onChange}
    placeholder={placeholder}
    className="input"
  />
)

export const Select = ({
  id,
  value,
  onChange,
  children,
}: {
  id?: string
  value?: string
  onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void
  children: React.ReactNode
}) => (
  <select id={id} value={value} onChange={onChange} className="input select">
    {children}
  </select>
)

export const Label = ({ htmlFor, children }: { htmlFor?: string; children: React.ReactNode }) => (
  <label htmlFor={htmlFor} className="field-label">
    {children}
  </label>
)

export const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={`card${className ? ' ' + className : ''}`}>{children}</div>
)

export const CardHeader = ({ children }: { children: React.ReactNode }) => (
  <div className="card__header">{children}</div>
)

export const CardTitle = ({ children }: { children: React.ReactNode }) => (
  <h3 className="card__title">{children}</h3>
)

export const CardContent = ({ children }: { children: React.ReactNode }) => (
  <div className="card__content">{children}</div>
)

import React from 'react'

export function Icon({ children }) {
  return <span className="icon" aria-hidden="true">{children}</span>
}

export function Button({
  children,
  tone = 'primary',
  onClick,
  disabled = false,
  className = '',
  type = 'button'
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`btn ${tone} ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

export function Badge({ children, tone = 'neutral', className = '' }) {
  return <span className={`badge ${tone} ${className}`}>{children}</span>
}

export function Card({ children, className = '' }) {
  return <section className={`card ${className}`}>{children}</section>
}

export function CardTitle({ title, detail, action }) {
  return (
    <div className="card-title">
      <div>
        <h2>{title}</h2>
        {detail && <p>{detail}</p>}
      </div>
      {action}
    </div>
  )
}

export function Metric({ label, value, change, tone = 'blue', icon = '▦', spark = '↗' }) {
  return (
    <Card className="metric">
      <div className={`metric-icon ${tone}`}>{icon}</div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        <small>{change}</small>
      </div>
      <span className="spark">{spark}</span>
    </Card>
  )
}

export function Field({ label, placeholder, required = false, children, error }) {
  return (
    <label className="field">
      <span>
        {label}
        {required && <b> *</b>}
      </span>
      {children || <input placeholder={placeholder} />}
      {error && <small style={{ color: 'var(--red)', fontSize: '8px' }}>{error}</small>}
    </label>
  )
}

export function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {children}
        </div>
      </div>
    </div>
  )
}

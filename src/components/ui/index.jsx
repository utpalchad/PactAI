import React, { useEffect, useId, useRef, useState } from 'react'
import { AlertCircle, ChevronDown, Inbox, X } from 'lucide-react'
import './foundation.css'

const classes = (...names) => names.filter(Boolean).join(' ')

export function Button({ variant = 'primary', busy, disabled, type = 'button', className, ...props }) {
  return <button {...props} type={type} disabled={disabled || busy} aria-busy={busy}
    className={classes('pa-button', 'pa-' + variant, className)} />
}

export function IconButton({ label, icon: Icon, ...props }) {
  return <Button variant="icon" {...props} aria-label={label}>
    <Icon size={19} aria-hidden="true" />
  </Button>
}

function Field({ as: Control, label, hint, error, id, 'aria-describedby': description, ...props }) {
  const fallback = useId()
  const field = id || fallback
  return <div className="pa-field">
    <label htmlFor={field}>{label}</label>
    <div>
      <Control {...props} id={field} aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={classes(description, (error || hint) && field + '-note') || undefined} />
      {Control === 'select' && <ChevronDown size={18} aria-hidden="true" />}
    </div>
    {(error || hint) && <small id={field + '-note'} role={error ? 'alert' : undefined}>{error || hint}</small>}
  </div>
}
export const Input = props => <Field {...props} as="input" />
export const Select = props => <Field {...props} as="select" />

export function Card({ image, children, className, ...props }) {
  return <article {...props} className={classes('pa-card', className)}>
    {image && <img loading="lazy" decoding="async" {...image} alt={image.alt ?? ''} />}
    <div>{children}</div>
  </article>
}
export const Badge = ({ tone = 'neutral', ...props }) => <span {...props} className="pa-badge" data-tone={tone} />
export const Skeleton = props => <div {...props} className="pa-skeleton" aria-hidden="true" />

export function Navigation({ label, items, current }) {
  return <nav className="pa-nav" aria-label={label}>
    {items.map(({ href, label }) => <a key={href} href={href}
      aria-current={href === current ? 'page' : undefined}>{label}</a>)}
  </nav>
}

export function Dialog({ open, onDismiss, title, children }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (open) dialog.showModal()
    return () => dialog.close()
  }, [open])
  return <dialog className="pa-dialog" ref={ref} aria-labelledby={id}
    onCancel={event => { event.preventDefault(); onDismiss() }}>
    <header><h2 id={id}>{title}</h2><IconButton icon={X} label="Close" onClick={onDismiss} /></header>
    {children}
  </dialog>
}

export function Tabs({ label, items, value, onChange }) {
  const id = useId()
  function move(event, index) {
    const count = items.length
    const next = { ArrowLeft: (index + count - 1) % count, ArrowRight: (index + 1) % count,
      Home: 0, End: count - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    event.currentTarget.parentElement.children[next].focus()
    onChange(items[next].id)
  }
  const selected = Math.max(0, items.findIndex(item => item.id === value))
  return <div className="pa-tabs">
    <div role="tablist" aria-label={label}>
      {items.map((item, i) => <button key={item.id} type="button" role="tab" id={id + '-tab-' + i}
        aria-controls={id + '-panel-' + i} aria-selected={i === selected} tabIndex={i === selected ? 0 : -1}
        onKeyDown={event => move(event, i)} onClick={() => onChange(item.id)}>{item.label}</button>)}
    </div>
    {items.map((item, i) => <div key={item.id} role="tabpanel" id={id + '-panel-' + i}
      aria-labelledby={id + '-tab-' + i} hidden={i !== selected} tabIndex={0}>{item.content}</div>)}
  </div>
}

function State({ icon: Icon, title, children, action, error }) {
  return <section className="pa-state">
    <Icon size={26} aria-hidden="true" />
    <div role={error ? 'alert' : 'status'}><h2>{title}</h2>{children}</div>
    {action}
  </section>
}
export const EmptyState = props => <State icon={Inbox} {...props} />
export const ErrorState = props => <State icon={AlertCircle} {...props} error />

// Keep mounted once at the application boundary. Notifications persist until dismissed.
export function useToasts() {
  const [messages, setMessages] = useState([])
  const counter = useRef(0)
  function notify(message, tone = 'neutral') {
    const id = ++counter.current
    setMessages(prev => [...prev, { id, message, tone }])
  }
  return { notify, messages, dismiss: id => setMessages(prev => prev.filter(m => m.id !== id)) }
}

export function ToastRegion({ messages, dismiss }) {
  return <section className="pa-toasts" aria-label="Notifications">
    {messages.map(({ id, message, tone }) => <div key={id} data-tone={tone}>
      <span role={tone === 'error' ? 'alert' : 'status'}>{message}</span>
      <IconButton icon={X} label="Dismiss notification" onClick={() => dismiss(id)} />
    </div>)}
  </section>
}

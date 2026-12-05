import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react'

export function Notice({ type = 'info', children }) {
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle
  return <div className={`notice ${type}`} role={type === 'error' ? 'alert' : 'status'}>
    <Icon size={18} aria-hidden="true" /><div>{children}</div>
  </div>
}

export function Loading({ children = 'Carregando…' }) {
  return <div className="loading" role="status"><LoaderCircle size={20} className="spin" aria-hidden="true" />{children}</div>
}

export function QueryState({ query, children }) {
  if (query.isPending) return <Loading />
  if (query.isError) return <Notice type="error">
    {query.error.message} <button className="text-button" onClick={() => query.refetch()}>Tentar novamente</button>
  </Notice>
  return children(query.data)
}

export function PageHeading({ eyebrow, title, description, action }) {
  return <header className="page-heading">
    <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
    {action}
  </header>
}

export function Empty({ icon: Icon, title, children }) {
  return <div className="empty">
    {Icon && <span className="tile-icon"><Icon size={23} aria-hidden="true" /></span>}
    <h2>{title}</h2>{children}
  </div>
}

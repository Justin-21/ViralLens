import { BookOpen, Check, X } from 'lucide-react'
import { Brand } from './brand'

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string
  onDismiss: () => void
}) {
  if (!message) return null
  return (
    <div className="inline-error" role="alert">
      <span>{message}</span>
      <button
        className="icon-button"
        onClick={onDismiss}
        aria-label="Dismiss error"
      >
        <X size={16} />
      </button>
    </div>
  )
}

export function Toast({
  message,
  onDismiss,
}: {
  message: string
  onDismiss: () => void
}) {
  if (!message) return null
  return (
    <div className="toast" role="status">
      <span>
        <Check size={17} />
      </span>
      {message}
      <button
        className="icon-button"
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        <X size={16} />
      </button>
    </div>
  )
}

export function LoadingScreen() {
  return (
    <div className="loading-screen">
      <span className="brand-mark inline-flex items-center justify-center">
        <BookOpen size={20} />
      </span>
      <span>Finding your library…</span>
    </div>
  )
}

export function SessionErrorScreen({
  message,
  onRetry,
  onLogout,
}: {
  message: string
  onRetry: () => void
  onLogout: () => void
}) {
  return (
    <div className="loading-screen">
      <Brand />
      <p role="alert">{message}</p>
      <button className="button primary" onClick={onRetry}>
        Retry connection
      </button>
      <button className="button secondary" onClick={onLogout}>
        Sign out
      </button>
    </div>
  )
}

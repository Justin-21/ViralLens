import type { Message } from '@/lib/api'

function fallbackLabel(message: Message) {
  if (message.mode !== 'local') return message.model ? 'AI answer' : ''
  if (message.fallbackReason === 'no_relevant_passages') return 'No evidence'
  if (message.sources?.length) return 'Local answer'
  if (message.fallbackReason === 'model_unavailable') return 'AI unavailable'
  if (message.fallbackReason === 'citations_unverified') return 'Unverified'
  return 'Local search'
}

function fallbackTitle(message: Message) {
  if (message.fallbackReason === 'model_unavailable')
    return 'The answer model was unavailable. Local evidence is shown only when verified.'
  if (message.fallbackReason === 'citations_unverified')
    return 'Generated citations could not be verified.'
  if (message.fallbackReason === 'model_not_configured')
    return 'No answer model is configured.'
  if (message.fallbackReason === 'no_relevant_passages')
    return 'No supporting evidence found in the selected files.'
  return message.model || 'Retrieved evidence'
}

export function AnswerStatus({ message }: { message: Message }) {
  const label = fallbackLabel(message)
  if (message.role !== 'assistant' || !label) return null
  return (
    <span
      className={`local-badge ${message.sources?.length ? 'badge-supported' : 'badge-muted'}`}
      title={fallbackTitle(message)}
    >
      {label}
    </span>
  )
}

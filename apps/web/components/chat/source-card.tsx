import { ChevronDown } from 'lucide-react'
import type { Source } from '@/lib/api'

export function SourceCard({
  source,
  selected,
  onClick,
}: {
  source: Source
  selected?: boolean
  onClick?: () => void
}) {
  return (
    <button
      className={`source-card ${selected ? 'source-selected' : ''}`}
      onClick={onClick}
      aria-expanded={Boolean(selected)}
    >
      <span className="source-number">{source.index}</span>
      <span className="source-copy">
        <b>{source.documentName}</b>
        <small>{source.page ? `Page ${source.page}` : 'Text excerpt'}</small>
      </span>
      <ChevronDown className={selected ? 'chevron-open' : ''} size={16} />
    </button>
  )
}

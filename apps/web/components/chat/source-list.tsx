import { BookOpen, Quote, X } from 'lucide-react'
import type { Source } from '@/lib/api'
import { SourceCard } from './source-card'

export function SourceList({
  sources,
  activeSourceId,
  onToggle,
  onClose,
}: {
  sources: Source[]
  activeSourceId: string | null
  onToggle: (id: string) => void
  onClose: () => void
}) {
  if (!sources.length) return null
  return (
    <div className="sources-block">
      <div className="sources-label">
        <BookOpen size={15} /> Sources <span>{sources.length}</span>
      </div>
      <div className="source-list">
        {sources.map((source) => (
          <div className="source-entry" key={source.id}>
            <SourceCard
              source={source}
              selected={activeSourceId === source.id}
              onClick={() => onToggle(source.id)}
            />
            {activeSourceId === source.id && (
              <div className="source-detail">
                <div className="source-detail-top">
                  <span>
                    <Quote size={15} /> Cited passage
                  </span>
                  <button
                    className="icon-button"
                    aria-label="Close source passage"
                    onClick={onClose}
                  >
                    <X size={16} />
                  </button>
                </div>
                <p>{source.excerpt}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

import { ArrowRight, Check, FileText, RefreshCw, Trash2 } from 'lucide-react'
import { formatSize, type DocumentItem } from '@/lib/api'
import { timeAgo } from '@/lib/format'

type Props = {
  document: DocumentItem
  busy: boolean
  onAsk: (id: string) => void
  onReplace: (document: DocumentItem) => void
  onDelete: (document: DocumentItem) => void
}

export function DocumentRow({
  document,
  busy,
  onAsk,
  onReplace,
  onDelete,
}: Props) {
  return (
    <article className="document-row">
      <div className="doc-file-icon">
        <FileText size={25} />
        <span>{document.name.split('.').pop()?.slice(0, 4).toUpperCase()}</span>
      </div>
      <div className="doc-name">
        <b title={document.name}>{document.name}</b>
        <span>
          {timeAgo(document.updated_at || document.created_at)} <i />{' '}
          {formatSize(document.size)} <i />{' '}
          {document.page_count
            ? `${document.page_count} pages`
            : `${document.chunk_count} sections`}
        </span>
      </div>
      <span className="indexed-tag">
        <Check size={14} /> Ready
      </span>
      <div className="document-actions">
        <button className="doc-ask" onClick={() => onAsk(document.id)}>
          Ask <ArrowRight size={16} />
        </button>
        <button
          className="icon-button replace-doc"
          disabled={busy}
          aria-label={`Replace ${document.name}`}
          title="Replace document"
          onClick={() => onReplace(document)}
        >
          <RefreshCw size={17} />
        </button>
        <button
          className="icon-button delete-doc"
          disabled={busy}
          aria-label={`Delete ${document.name}`}
          title="Delete document"
          onClick={() => onDelete(document)}
        >
          <Trash2 size={18} />
        </button>
      </div>
    </article>
  )
}

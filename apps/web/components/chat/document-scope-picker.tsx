import { Check, ChevronDown, Files, FileText, X } from 'lucide-react'
import type { DocumentItem } from '@/lib/api'

export type ScopeProps = {
  documents: DocumentItem[]
  selected: string[]
  restricted: boolean
  open: boolean
  busy: boolean
  onOpenChange: (open: boolean) => void
  onSelectAll: () => void
  onToggleDocument: (id: string) => void
}

export function DocumentScopePicker({
  documents,
  selected,
  restricted,
  open,
  busy,
  onOpenChange,
  onSelectAll,
  onToggleDocument,
}: ScopeProps) {
  const scopeLabel = restricted
    ? selected.length
      ? `${selected.length} selected`
      : 'Choose documents'
    : 'All documents'
  return (
    <div className="composer-scope">
      <div className="scope-anchor">
        <button
          className="scope-button"
          disabled={busy || !documents.length}
          aria-expanded={open}
          onClick={() => onOpenChange(!open)}
        >
          <Files size={16} />
          {scopeLabel}
          <ChevronDown size={15} />
        </button>
        {open && (
          <div
            className="scope-picker"
            role="group"
            aria-label="Choose documents"
          >
            <div className="scope-picker-heading">
              <b>Search in</b>
              <button
                className="icon-button"
                aria-label="Close file selection"
                onClick={() => onOpenChange(false)}
              >
                <X size={16} />
              </button>
            </div>
            <button
              className="scope-option"
              aria-pressed={!restricted}
              disabled={busy}
              onClick={() => {
                onSelectAll()
                onOpenChange(false)
              }}
            >
              <Files size={16} />
              <span>All documents</span>
              {!restricted && <Check size={16} />}
            </button>
            {documents.map((document) => (
              <button
                className="scope-option"
                key={document.id}
                aria-pressed={restricted && selected.includes(document.id)}
                disabled={busy}
                onClick={() => onToggleDocument(document.id)}
              >
                <FileText size={16} />
                <span>{document.name}</span>
                {selected.includes(document.id) && <Check size={16} />}
              </button>
            ))}
            <button
              className="button primary scope-done"
              onClick={() => onOpenChange(false)}
            >
              Done
            </button>
          </div>
        )}
      </div>
      {restricted && selected.length > 0 && (
        <span
          className="scope-summary"
          title={documents
            .filter((d) => selected.includes(d.id))
            .map((d) => d.name)
            .join(', ')}
        >
          {selected.length === 1
            ? documents.find((d) => d.id === selected[0])?.name
            : `${selected.length} files selected`}
        </span>
      )}
    </div>
  )
}

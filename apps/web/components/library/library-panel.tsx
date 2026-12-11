'use client'

import {
  ArrowRight,
  FileUp,
  FolderOpen,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { formatSize, type DocumentItem } from '@/lib/api'
import { ErrorBanner } from '@/components/shared/feedback'
import { DocumentRow } from './document-row'

type Props = {
  documents: DocumentItem[]
  uploadBusy: boolean
  aiConfigured: boolean
  error: string
  filter: string
  onFilterChange: (value: string) => void
  onUpload: () => void
  onLoadDemo: () => void
  onAsk: (id: string) => void
  onReplace: (document: DocumentItem) => void
  onDelete: (document: DocumentItem) => void
  onDismissError: () => void
}

export function LibraryPanel({
  documents,
  uploadBusy,
  aiConfigured,
  error,
  filter,
  onFilterChange,
  onUpload,
  onLoadDemo,
  onAsk,
  onReplace,
  onDelete,
  onDismissError,
}: Props) {
  const visibleDocs = documents.filter((d) =>
    d.name.toLowerCase().includes(filter.toLowerCase()),
  )
  const totalSize = documents.reduce((sum, d) => sum + d.size, 0)

  return (
    <section className="library-page">
      <div className="library-heading">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h1>
            Library<span>.</span>
          </h1>
          <p>
            {documents.length}{' '}
            {documents.length === 1 ? 'document' : 'documents'} ·{' '}
            {formatSize(totalSize)}
          </p>
        </div>
        <button
          className="button primary"
          onClick={onUpload}
          disabled={uploadBusy}
        >
          <Plus size={19} />
          {uploadBusy ? 'Uploading…' : 'Add documents'}
        </button>
      </div>
      <button className="upload-zone" onClick={onUpload} disabled={uploadBusy}>
        <span className="upload-icon">
          <FileUp size={26} />
        </span>
        <span>
          <b>
            {uploadBusy ? 'Reading your documents…' : 'Drop files or browse'}
          </b>
          <small>PDF, DOCX, TXT, MD · up to 20 MB</small>
        </span>
        <ArrowRight size={20} />
      </button>
      <ErrorBanner message={error} onDismiss={onDismissError} />
      <div className="library-toolbar">
        <h2>
          All documents <span>{documents.length}</span>
        </h2>
        {documents.length > 0 && (
          <label className="search-box">
            <Search size={18} />
            <input
              aria-label="Search documents"
              placeholder="Search files"
              value={filter}
              onChange={(e) => onFilterChange(e.target.value)}
            />
          </label>
        )}
      </div>
      {visibleDocs.length ? (
        <div className="document-list">
          {visibleDocs.map((document, index) => (
            <DocumentRow
              key={document.id}
              document={document}
              index={index}
              busy={uploadBusy}
              onAsk={onAsk}
              onReplace={onReplace}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : (
        <div className="empty-library">
          <div className="empty-art">
            <FolderOpen size={34} />
          </div>
          <h3>
            {documents.length ? 'No matching files' : 'Your library is empty'}
          </h3>
          <p>
            {documents.length
              ? 'Try a different search.'
              : 'Add your first document to start exploring.'}
          </p>
          {documents.length ? (
            <button
              className="button secondary"
              onClick={() => onFilterChange('')}
            >
              Clear search
            </button>
          ) : (
            <button
              className="demo-document-button"
              disabled={uploadBusy}
              onClick={onLoadDemo}
            >
              <Sparkles size={16} /> Try a fictional sample document{' '}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      )}
      <p className="library-foot">
        <ShieldCheck size={15} />
        {aiConfigured
          ? 'Files are scoped to your account; text is sent to the configured provider.'
          : 'Files are scoped to your account.'}
      </p>
    </section>
  )
}

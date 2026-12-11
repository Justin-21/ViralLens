import type { KeyboardEvent, RefObject } from 'react'
import { ArrowUp, Paperclip } from 'lucide-react'
import { ErrorBanner } from '@/components/shared/feedback'
import { DocumentScopePicker, type ScopeProps } from './document-scope-picker'

export type ComposerProps = {
  scope: ScopeProps
  question: string
  questionRef: RefObject<HTMLTextAreaElement | null>
  ready: boolean
  busy: boolean
  uploadBusy: boolean
  aiConfigured: boolean
  error: string
  onQuestionChange: (value: string) => void
  onAsk: () => void
  onUpload: () => void
  onDismissError: () => void
}

export function ChatComposer({
  scope,
  question,
  questionRef,
  ready,
  busy,
  uploadBusy,
  aiConfigured,
  error,
  onQuestionChange,
  onAsk,
  onUpload,
  onDismissError,
}: ComposerProps) {
  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      onAsk()
    }
  }

  return (
    <div className="composer-wrap">
      <ErrorBanner message={error} onDismiss={onDismissError} />
      <div className="composer">
        <DocumentScopePicker {...scope} />
        <textarea
          ref={questionRef}
          rows={2}
          maxLength={2000}
          placeholder={
            scope.documents.length
              ? 'Ask anything about your documents…'
              : 'Upload a document to begin…'
          }
          aria-label="Ask a question"
          value={question}
          onChange={(e) => onQuestionChange(e.target.value)}
          onKeyDown={handleKey}
          disabled={!ready}
        />
        <div className="composer-footer">
          <button
            className="icon-button composer-upload"
            title="Attach document"
            aria-label="Attach document"
            onClick={onUpload}
            disabled={uploadBusy}
          >
            <Paperclip size={20} />
          </button>
          <div className="composer-send-group">
            <span className="key-hint">Enter to send</span>
            <button
              className="send-button"
              aria-label="Send question"
              disabled={!question.trim() || busy || uploadBusy || !ready}
              onClick={onAsk}
            >
              <ArrowUp size={22} />
            </button>
          </div>
        </div>
      </div>
      <p className="composer-caption">
        {aiConfigured
          ? 'Relevant text is sent to your configured AI provider. '
          : ''}
        Always check the cited sources.
      </p>
    </div>
  )
}

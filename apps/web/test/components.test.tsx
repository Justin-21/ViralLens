import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { ChatMessage } from '../components/chat/chat-message'
import { ChatWelcome } from '../components/chat/chat-welcome'
import { DocumentScopePicker } from '../components/chat/document-scope-picker'
import { DocumentRow } from '../components/library/document-row'
import type { DocumentItem, Source } from '../lib/api'

const noop = () => {}
const document: DocumentItem = {
  id: 'doc-1',
  name: 'Handbook.pdf',
  mime_type: 'application/pdf',
  size: 1024,
  page_count: 10,
  chunk_count: 20,
  created_at: '2026-01-01T00:00:00Z',
}
const source: Source = {
  id: 'source-1',
  documentId: document.id,
  documentName: document.name,
  page: 3,
  excerpt: 'Annual leave is 20 days.',
  index: 1,
}

test('supported local answer renders its citation and evidence', () => {
  const html = renderToStaticMarkup(
    <ChatMessage
      message={{
        role: 'assistant',
        content: 'Annual leave is 20 days. [1]',
        sources: [source],
        mode: 'local',
        fallbackReason: 'model_unavailable',
      }}
      userName="Test User"
      activeSourceId={source.id}
      onOpenCitation={noop}
      onToggleCitation={noop}
      onCloseCitation={noop}
    />,
  )
  assert.match(html, /Local answer/)
  assert.match(html, /aria-label="Open citation 1"/)
  assert.match(html, /Page 3/)
  assert.match(html, /Handbook\.pdf/)
  assert.match(html, /Annual leave is 20 days\./)
})

test('unsupported answer does not render a citation or supported badge', () => {
  const html = renderToStaticMarkup(
    <ChatMessage
      message={{
        role: 'assistant',
        content: 'No evidence found.',
        sources: [],
        mode: 'local',
        fallbackReason: 'no_relevant_passages',
      }}
      userName="Test User"
      activeSourceId={null}
      onOpenCitation={noop}
      onToggleCitation={noop}
      onCloseCitation={noop}
    />,
  )
  assert.match(html, /No evidence/)
  assert.match(html, /badge-muted/)
  assert.doesNotMatch(html, /inline-citation|source-card|badge-supported/)
})

test('document scope reflects the selected document', () => {
  const html = renderToStaticMarkup(
    <DocumentScopePicker
      documents={[document]}
      selected={[document.id]}
      restricted
      open
      busy={false}
      onOpenChange={noop}
      onSelectAll={noop}
      onToggleDocument={noop}
    />,
  )
  assert.match(html, /1 selected/)
  assert.match(html, /aria-pressed="true"/)
  assert.match(html, /Handbook\.pdf/)
})

test('empty workspace offers upload and sample actions', () => {
  const html = renderToStaticMarkup(
    <ChatWelcome
      hasDocuments={false}
      sampleInScope={false}
      ready={false}
      busy={false}
      uploadBusy={false}
      onAsk={noop}
      onUpload={noop}
      onLoadDemo={noop}
    />,
  )
  assert.match(html, /Upload a document/)
  assert.match(html, /Try a fictional sample document/)
})

test('document row exposes replacement and deletion actions', () => {
  const html = renderToStaticMarkup(
    <DocumentRow
      document={document}
      index={0}
      busy={false}
      onAsk={noop}
      onReplace={noop}
      onDelete={noop}
    />,
  )
  assert.match(html, /10 pages/)
  assert.match(html, /aria-label="Replace Handbook\.pdf"/)
  assert.match(html, /aria-label="Delete Handbook\.pdf"/)
})

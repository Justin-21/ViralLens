import type { StoredChunk, StoredDocument } from '../db.js'

/** Legacy uploads have no revision field. Never include staged or superseded chunks. */
export function activeRevisionFilter(documents: Pick<StoredDocument, '_id' | 'revision'>[]) {
  return documents.map(document => ({
    documentId: document._id,
    revision: document.revision === undefined ? { $exists: false } : document.revision,
  }))
}

export function isActiveChunk(chunk: Pick<StoredChunk, 'documentId' | 'revision'>, document: Pick<StoredDocument, '_id' | 'revision'>) {
  return chunk.documentId.equals(document._id) && chunk.revision === document.revision
}

export function revisionCondition(revision: string | undefined) {
  return revision === undefined ? { $exists: false } : revision
}

export function normalizeDocumentName(originalName: string) {
  return originalName.split(/[\\/]/).pop()!.replace(/[\u0000-\u001f]/g, '_').slice(0, 200)
}

/** Prevent a response from publishing evidence that changed while the provider was running. */
export function revisionsUnchanged(
  before: Pick<StoredDocument, '_id' | 'revision'>[],
  after: Pick<StoredDocument, '_id' | 'revision'>[],
) {
  const revisions = new Map(after.map(d => [d._id.toHexString(), d.revision]))
  return before.every(d => revisions.has(d._id.toHexString()) && revisions.get(d._id.toHexString()) === d.revision)
}

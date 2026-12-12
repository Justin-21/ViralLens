import { documents, type ObjectId, type StoredDocument } from "../db.js";

export function documentDto(document: StoredDocument) {
  return {
    id: document._id.toHexString(),
    name: document.name,
    mime_type: document.mimeType,
    size: document.size,
    page_count: document.pageCount,
    chunk_count: document.chunkCount,
    created_at: document.createdAt.toISOString(),
    updated_at: document.updatedAt?.toISOString(),
    revision: document.revision,
  };
}

export async function listDocuments(userId: ObjectId) {
  const list = await documents.find({ userId }).sort({ createdAt: -1 }).toArray();
  return list.map(documentDto);
}

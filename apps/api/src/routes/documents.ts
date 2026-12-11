import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { chunks, documents, ObjectId, users, type StoredChunk, type StoredDocument } from "../db.js";
import { uploadDir } from "../config.js";
import { asAuthRequest, auth } from "../middleware/auth.js";
import { extractDocument } from "../services/document-ingestion.js";
import { embedTexts, getEmbeddingModel } from "../services/embeddings.js";
import { normalizeDocumentName, revisionCondition } from "../services/document-revisions.js";

const router = Router();
const allowedExt = new Set([".pdf", ".docx", ".txt", ".md"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1, fields: 1, fieldSize: 100, parts: 2 },
  fileFilter: (_req, file, cb) => {
    if (!allowedExt.has(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error("Upload a PDF, DOCX, TXT, or MD file."));
    }
    cb(null, true);
  },
});

function documentDto(document: StoredDocument) {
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

function parseObjectId(value: string) {
  return ObjectId.isValid(value) && new ObjectId(value).toHexString() === value.toLowerCase()
    ? new ObjectId(value)
    : null;
}

router.get("/", auth, async (req, res, next) => {
  try {
    const { userId } = asAuthRequest(req).auth;
    const list = await documents.find({ userId }).sort({ createdAt: -1 }).toArray();
    return res.json({ documents: list.map(documentDto) });
  } catch (error) {
    return next(error);
  }
});

router.post(
  "/",
  auth,
  (req, res, next) => upload.single("file")(req, res, (error) => (error ? next(error) : next())),
  async (req, res, next) => {
    const { userId } = asAuthRequest(req).auth;
    let staged: { documentId: ObjectId; revision: string } | undefined;
    let published = false;
    try {
      const file = req.file;
      if (!file) return res.status(400).json({ error: "Choose a file to upload." });
      const currentUser = await users.findOne({ _id: userId, status: "active" }, { projection: { _id: 1 } });
      if (!currentUser) return res.status(401).json({ error: "This account is no longer active." });
      const name = normalizeDocumentName(file.originalname);
      if (!name) return res.status(400).json({ error: "Choose a valid filename." });
      const replaceId = typeof req.body?.replaceDocumentId === "string" ? parseObjectId(req.body.replaceDocumentId) : null;
      if (req.body?.replaceDocumentId && !replaceId) return res.status(400).json({ error: "Invalid replacement document." });
      const previous = replaceId ? await documents.findOne({ _id: replaceId, userId }) : null;
      if (replaceId && !previous) return res.status(404).json({ error: "Document to replace was not found." });
      const duplicate = await documents.findOne({ userId, name, ...(previous ? { _id: { $ne: previous._id } } : {}) }, { projection: { _id: 1 } });
      if (duplicate) return res.status(409).json({ error: "A document with this name already exists. Replace it from the library or choose another filename." });
      if (!previous) {
        const count = await documents.countDocuments({ userId });
        if (count >= 25) return res.status(400).json({ error: "You can keep up to 25 documents in your library." });
      }
      if (!file.buffer.length) return res.status(400).json({ error: "This file is empty." });
      if (file.originalname.toLowerCase().endsWith(".pdf") && file.buffer.subarray(0, 4).toString() !== "%PDF") {
        return res.status(400).json({ error: "This file does not look like a valid PDF." });
      }
      let extracted: Awaited<ReturnType<typeof extractDocument>>;
      try { extracted = await extractDocument(file); } catch {
        return res.status(422).json({ error: "This document could not be read completely. Try an unencrypted, text-based PDF or another supported file." });
      }
      if (!extracted.chunks.length) {
        return res.status(422).json({ error: "No readable text was found. Scanned PDFs need OCR before they can be used." });
      }
      if (extracted.chunks.length > 1500) {
        return res.status(413).json({ error: "This document is too long to index (maximum 1,500 text sections)." });
      }
      let embeddings: number[][] | null = null;
      try {
        embeddings = await embedTexts(extracted.chunks.map((chunk) => chunk.content));
      } catch {
        console.warn("Passage embeddings were skipped for this upload; keyword retrieval remains available.");
      }
      const documentId = previous?._id || new ObjectId();
      const revision = randomUUID();
      staged = { documentId, revision };
      const now = new Date();
      const record: StoredDocument = {
        _id: documentId,
        userId,
        name,
        mimeType: file.mimetype,
        size: file.size,
        // Originals are not needed for this Q&A product; retain only metadata
        // and extracted text in MongoDB, which survives free-host restarts.
        storageKey: "",
        revision,
        pageCount: extracted.pageCount,
        chunkCount: extracted.chunks.length,
        createdAt: previous?.createdAt || now,
        updatedAt: now,
      };
      const passageRecords: StoredChunk[] = extracted.chunks.map((chunk, index) => {
        const embedding = embeddings?.[index];
        return {
          _id: new ObjectId(), documentId, userId, revision,
          pageNumber: chunk.pageNumber, content: chunk.content,
          ...(embedding ? { embedding, embeddingModel: getEmbeddingModel() } : {}),
        };
      });
      // Index the new revision first; it is invisible until metadata points to it.
      await chunks.insertMany(passageRecords, { ordered: true });
      const stillActive = await users.findOne({ _id: userId, status: "active" }, { projection: { _id: 1 } });
      if (!stillActive) {
        await chunks.deleteMany({ ...staged, userId });
        return res.status(401).json({ error: "This account is no longer active." });
      }
      if (previous) {
        const replaced = await documents.replaceOne({ _id: documentId, userId, revision: revisionCondition(previous.revision) }, record);
        if (!replaced.matchedCount) {
          await chunks.deleteMany({ ...staged, userId });
          return res.status(409).json({ error: "This document changed during upload. Refresh and try again." });
        }
      } else {
        await documents.insertOne(record);
      }
      published = true;
      if (previous) {
        // Queries use the active revision even if old-chunk cleanup fails.
        await chunks.deleteMany({ documentId, userId, revision: revisionCondition(previous.revision) })
          .catch(() => console.warn("Superseded document revision cleanup failed."));
        if (previous.storageKey) await unlink(path.join(uploadDir, path.basename(previous.storageKey))).catch(() => undefined);
      }
      return res.status(previous ? 200 : 201).json({ document: documentDto(record) });
    } catch (error) {
      if (staged && !published) await chunks.deleteMany({ ...staged, userId }).catch(() => undefined);
      if (error && typeof error === "object" && "code" in error && error.code === 11000) return res.status(409).json({ error: "A document with this name already exists. Refresh your library." });
      return next(error);
    }
  },
);

router.delete("/:id", auth, async (req, res, next) => {
  const { userId } = asAuthRequest(req).auth;
  const routeId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const documentId = routeId ? parseObjectId(routeId) : null;
  if (!documentId) return res.status(404).json({ error: "Document not found." });
  try {
    const document = await documents.findOne({ _id: documentId, userId });
    if (!document) return res.status(404).json({ error: "Document not found." });
    const deleted = await documents.deleteOne({ _id: documentId, userId, revision: revisionCondition(document.revision) });
    if (!deleted.deletedCount) return res.status(409).json({ error: "Document changed. Refresh and try again." });
    await chunks.deleteMany({ documentId, userId });
    if (document.storageKey) await unlink(path.join(uploadDir, path.basename(document.storageKey))).catch(() => undefined);
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

export default router;

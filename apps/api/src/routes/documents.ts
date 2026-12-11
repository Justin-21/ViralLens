import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { chunks, documents, ObjectId, users, type StoredChunk, type StoredDocument } from "../db.js";
import { uploadDir } from "../config.js";
import { asAuthRequest, auth } from "../middleware/auth.js";
import { extractDocument } from "../services/document-ingestion.js";
import { embedTexts, getEmbeddingModel } from "../services/embeddings.js";

const router = Router();
const allowedExt = new Set([".pdf", ".docx", ".txt", ".md"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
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
    let storageKey: string | undefined;
    let insertedDocumentId: ObjectId | undefined;
    try {
      const file = req.file;
      if (!file) return res.status(400).json({ error: "Choose a file to upload." });
      const currentUser = await users.findOne({ _id: userId, status: "active" }, { projection: { _id: 1 } });
      if (!currentUser) return res.status(401).json({ error: "This account is no longer active." });
      const count = await documents.countDocuments({ userId });
      if (count >= 25) return res.status(400).json({ error: "You can keep up to 25 documents in your library." });
      if (!file.buffer.length) return res.status(400).json({ error: "This file is empty." });
      if (file.originalname.toLowerCase().endsWith(".pdf") && file.buffer.subarray(0, 4).toString() !== "%PDF") {
        return res.status(400).json({ error: "This file does not look like a valid PDF." });
      }
      const extracted = await extractDocument(file);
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
      const name = path.basename(file.originalname).replace(/[\u0000-\u001f]/g, "_").slice(0, 200);
      const ext = path.extname(name).toLowerCase();
      const documentId = new ObjectId();
      storageKey = `${randomUUID()}${ext}`;
      insertedDocumentId = documentId;
      const createdAt = new Date();
      const record: StoredDocument = {
        _id: documentId,
        userId,
        name,
        mimeType: file.mimetype,
        size: file.size,
        storageKey,
        pageCount: extracted.pageCount,
        chunkCount: extracted.chunks.length,
        createdAt,
      };
      await writeFile(path.join(uploadDir, storageKey), file.buffer, { flag: "wx", mode: 0o600 });
      await documents.insertOne(record);
      const passageRecords: StoredChunk[] = extracted.chunks.map((chunk, index) => {
        const embedding = embeddings?.[index];
        return {
          _id: new ObjectId(),
          documentId,
          userId,
          pageNumber: chunk.pageNumber,
          content: chunk.content,
          ...(embedding ? { embedding, embeddingModel: getEmbeddingModel() } : {}),
        };
      });
      try {
        await chunks.insertMany(passageRecords, { ordered: true });
      } catch (error) {
        await chunks.deleteMany({ documentId, userId }).catch(() => undefined);
        await documents.deleteOne({ _id: documentId, userId }).catch(() => undefined);
        throw error;
      }
      return res.status(201).json({ document: documentDto(record) });
    } catch (error) {
      if (insertedDocumentId) {
        await chunks.deleteMany({ documentId: insertedDocumentId, userId }).catch(() => undefined);
        await documents.deleteOne({ _id: insertedDocumentId, userId }).catch(() => undefined);
      }
      if (storageKey) await unlink(path.join(uploadDir, storageKey)).catch(() => undefined);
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
    await chunks.deleteMany({ documentId, userId });
    const deleted = await documents.deleteOne({ _id: documentId, userId });
    if (!deleted.deletedCount) return res.status(404).json({ error: "Document not found." });
    await unlink(path.join(uploadDir, path.basename(document.storageKey))).catch(() => undefined);
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

export default router;

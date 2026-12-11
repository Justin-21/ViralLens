import { Router } from 'express'
import { z } from 'zod'
import { chunks, documents, ObjectId } from '../db.js'
import { asAuthRequest, auth } from '../middleware/auth.js'
import { answerFromDocuments } from '../services/rag.js'
import { activeRevisionFilter, isActiveChunk, revisionsUnchanged } from '../services/document-revisions.js'

const router = Router()
const bodySchema = z.object({
  question: z.string().trim().min(2).max(2000),
  documentIds: z
    .array(z.string().regex(/^[a-f\d]{24}$/i))
    .min(1)
    .max(25)
    .optional(),
})

router.post('/', auth, async (req, res, next) => {
  try {
    const parsed = bodySchema.safeParse(req.body)
    if (!parsed.success)
      return res
        .status(400)
        .json({ error: 'Write a question up to 2,000 characters.' })
    const { userId } = asAuthRequest(req).auth
    const ids = [
      ...new Set((parsed.data.documentIds || []).map((id) => id.toLowerCase())),
    ].map(id => new ObjectId(id))
    if (ids.length) {
      const ownedCount = await documents.countDocuments({
        _id: { $in: ids },
        userId,
      })
      if (ownedCount !== ids.length) {
        return res
          .status(403)
          .json({
            error: 'One or more selected documents are not in your library.',
          })
      }
    }
    const documentFilter = ids.length
      ? { _id: { $in: ids }, userId }
      : { userId }
    const ownedDocuments = await documents.find(documentFilter).toArray()
    if (!ownedDocuments.length) {
      return res
        .status(400)
        .json({
          error: 'Upload a document first, then ask a question about it.',
        })
    }
    const documentById = new Map(
      ownedDocuments.map((document) => [document._id.toHexString(), document]),
    )
    const passageFilter = { userId, $or: activeRevisionFilter(ownedDocuments) }
    const passageRows = await chunks.find(passageFilter).toArray()
    const passages = passageRows.flatMap((passage) => {
      const document = documentById.get(passage.documentId.toHexString())
      return document && isActiveChunk(passage, document) ? [{ ...passage, document }] : []
    })
    if (!passages.length)
      return res
        .status(400)
        .json({ error: 'No indexed text was found for these documents.' })
    const result = await answerFromDocuments(parsed.data.question, passages)
    const current = await documents.find({ userId, _id: { $in: ownedDocuments.map(d => d._id) } }, { projection: { _id: 1, revision: 1 } }).toArray()
    if (!revisionsUnchanged(ownedDocuments, current)) return res.status(409).json({ error: 'A selected document changed during the request. Ask again to use the latest version.' })
    return res.json(result)
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith('The AI service could not answer')
    ) {
      return res.status(502).json({ error: error.message })
    }
    return next(error)
  }
})

export default router

import { chunks, mongoClient, type StoredChunk } from "../db.js";
import { getEmbeddingModel, embedTexts } from "../services/embeddings.js";

const BATCH_SIZE = 64;

async function backfill() {
  if (!process.env.OPENROUTER_API_KEY && !process.env.OPENAI_API_KEY) {
    throw new Error("Set OPENROUTER_API_KEY or OPENAI_API_KEY before backfilling passage embeddings.");
  }
  const cursor = chunks.find(
    { $or: [{ embedding: { $exists: false } }, { embeddingModel: { $ne: getEmbeddingModel() } }] },
    { projection: { _id: 1, content: 1 } },
  ).batchSize(BATCH_SIZE);

  let batch: Array<Pick<StoredChunk, "_id" | "content">> = [];
  let updated = 0;
  const saveBatch = async () => {
    if (!batch.length) return;
    const current = batch;
    batch = [];
    const vectors = await embedTexts(current.map((chunk) => chunk.content));
    if (!vectors) throw new Error("Embedding provider is not configured.");
    await chunks.bulkWrite(current.map((chunk, index) => {
      const embedding = vectors[index];
      if (!embedding) throw new Error("Embedding provider returned a missing vector.");
      return {
        updateOne: {
          filter: { _id: chunk._id },
          update: { $set: { embedding, embeddingModel: getEmbeddingModel() } },
        },
      };
    }), { ordered: false });
    updated += current.length;
    console.info(`Embedded ${updated} passages.`);
  };

  for await (const chunk of cursor) {
    batch.push(chunk);
    if (batch.length === BATCH_SIZE) await saveBatch();
  }
  await saveBatch();
  console.info(`Embedding backfill complete. Updated ${updated} passages.`);
}

try {
  await backfill();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Embedding backfill failed.");
  process.exitCode = 1;
} finally {
  await mongoClient.close();
}

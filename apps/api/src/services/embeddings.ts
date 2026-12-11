export const EMBEDDING_MODEL = "openai/text-embedding-3-small";
export const EMBEDDING_DIMENSIONS = 1536;
const EMBEDDING_BATCH_SIZE = 64;

type EmbeddingResponse = {
  data?: Array<{ index: number; embedding: number[] }>;
};

export type EmbeddingTask = "document" | "query";

/** Chat and embeddings are independently configured so free chat can run without paid embeddings. */
export function embeddingsEnabled() {
  return process.env.EMBEDDINGS_ENABLED?.trim().toLowerCase() !== "false" &&
    Boolean(process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY);
}

export function getEmbeddingModel() {
  if (process.env.OPENROUTER_API_KEY) {
    return process.env.OPENROUTER_EMBEDDING_MODEL || EMBEDDING_MODEL;
  }
  return process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";
}

/** Returns null when no embedding provider is configured; callers can use lexical retrieval. */
export async function embedTexts(texts: string[], task: EmbeddingTask = "document"): Promise<number[][] | null> {
  if (!embeddingsEnabled()) return null;
  const openRouterKey = process.env.OPENROUTER_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  const apiKey = openRouterKey || openAiKey;
  if (!apiKey) return null;
  if (!texts.length) return [];

  const model = getEmbeddingModel();
  const endpoint = openRouterKey
    ? "https://openrouter.ai/api/v1/embeddings"
    : "https://api.openai.com/v1/embeddings";

  const vectors: number[][] = new Array(texts.length);
  for (let offset = 0; offset < texts.length; offset += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(offset, offset + EMBEDDING_BATCH_SIZE);
    const response = await fetch(endpoint, {
      method: "POST",
      signal: AbortSignal.timeout(30_000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(openRouterKey
          ? { "HTTP-Referer": "https://virallens.local", "X-Title": "ViralLens" }
          : {}),
      },
      body: JSON.stringify({
        model,
        input: batch,
        dimensions: EMBEDDING_DIMENSIONS,
        encoding_format: "float",
      }),
    });
    if (!response.ok) {
      console.error("Embedding request failed", response.status);
      throw new Error("Embedding service is temporarily unavailable.");
    }

    const result = await response.json() as EmbeddingResponse;
    if (!result.data || result.data.length !== batch.length) {
      throw new Error("Embedding service returned an incomplete result.");
    }
    for (const item of result.data) {
      if (!Number.isInteger(item.index) || item.index < 0 || item.index >= batch.length || vectors[offset + item.index] || !Array.isArray(item.embedding) || item.embedding.length !== EMBEDDING_DIMENSIONS || !item.embedding.every(Number.isFinite)) {
        throw new Error("Embedding service returned a vector with an unexpected size.");
      }
      vectors[offset + item.index] = item.embedding;
    }
  }
  if (Array.from(vectors).some((vector) => !vector)) {
    throw new Error("Embedding service returned a missing vector.");
  }
  return vectors;
}

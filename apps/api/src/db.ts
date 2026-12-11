import dotenv from "dotenv";
import { MongoClient, ObjectId, type Collection, type Document } from "mongodb";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
export const projectRoot = path.resolve(here, "../../..");
dotenv.config({ path: path.join(projectRoot, ".env") });

const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const databaseName = process.env.MONGODB_DB_NAME || "virallens";
export const mongoClient = new MongoClient(mongoUri, {
  appName: "ViralLens",
  serverSelectionTimeoutMS: 10_000,
});

try {
  await mongoClient.connect();
} catch (error) {
  throw new Error(
    `Cannot connect to MongoDB. Start the local database with \"docker compose up -d mongodb\" or set MONGODB_URI to a reachable MongoDB deployment.`,
    { cause: error },
  );
}

export const mongoDb = mongoClient.db(databaseName);
await mongoDb.command({ ping: 1 });

export interface UserRecord extends Document {
  _id: ObjectId;
  name: string;
  email: string;
  emailNormalized: string;
  passwordHash: string;
  status: "active" | "deleting";
  createdAt: Date;
  updatedAt: Date;
}

export interface SessionRecord extends Document {
  _id: ObjectId;
  userId: ObjectId;
  tokenHash: string;
  createdAt: Date;
  lastUsedAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface StoredDocument extends Document {
  _id: ObjectId;
  userId: ObjectId;
  name: string;
  mimeType: string;
  size: number;
  storageKey: string;
  revision?: string;
  updatedAt?: Date;
  pageCount: number | null;
  chunkCount: number;
  createdAt: Date;
}

export interface StoredChunk extends Document {
  _id: ObjectId;
  documentId: ObjectId;
  userId: ObjectId;
  pageNumber: number | null;
  content: string;
  revision?: string;
  embedding?: number[];
  embeddingModel?: string;
}

export const users: Collection<UserRecord> = mongoDb.collection("users");
export const sessions: Collection<SessionRecord> = mongoDb.collection("auth_sessions");
export const documents: Collection<StoredDocument> = mongoDb.collection("documents");
export const chunks: Collection<StoredChunk> = mongoDb.collection("chunks");
export const VECTOR_SEARCH_INDEX = "virallens_chunks_vector_v2";

await Promise.all([
  users.createIndex({ emailNormalized: 1 }, { unique: true, name: "users_email_unique" }),
  sessions.createIndex({ tokenHash: 1 }, { unique: true, name: "sessions_token_hash_unique" }),
  sessions.createIndex({ userId: 1, revokedAt: 1 }, { name: "sessions_by_user" }),
  sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "sessions_expire_at" }),
  documents.createIndex({ userId: 1, createdAt: -1 }, { name: "documents_by_owner" }),
  // Legacy documents may share names. Enforce uniqueness for new revisions.
  documents.createIndex({ userId: 1, name: 1 }, { unique: true, partialFilterExpression: { revision: { $type: "string" } }, name: "documents_unique_active_name" }),
  chunks.createIndex({ userId: 1, documentId: 1 }, { name: "chunks_by_owner_and_document" }),
  chunks.createIndex({ userId: 1, documentId: 1, revision: 1 }, { name: "chunks_by_active_revision" }),
]);

try {
  const indexes = await chunks.listSearchIndexes().toArray();
  if (!indexes.some((index) => index.name === VECTOR_SEARCH_INDEX)) {
    await chunks.createSearchIndex({
      name: VECTOR_SEARCH_INDEX,
      type: "vectorSearch",
      definition: {
        fields: [
          { type: "vector", path: "embedding", numDimensions: 1536, similarity: "cosine" },
          { type: "filter", path: "userId" },
          { type: "filter", path: "documentId" },
          { type: "filter", path: "embeddingModel" },
        ],
      },
    });
    console.info("Requested MongoDB Vector Search index creation.");
  }
} catch {
  console.warn("MongoDB Vector Search index is unavailable; chat will use keyword retrieval until it is ready.");
}

export { ObjectId };

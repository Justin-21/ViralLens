# ViralLens — Chat with your documents

A private document workspace for asking plain-language questions and seeing the passages behind each answer. Built as a TypeScript Next.js frontend using Tailwind CSS 4 utility classes and custom component CSS, plus a TypeScript Express API backed by MongoDB.

## Run locally

**Requirements:** Node.js 22.18+, npm, and Docker Desktop. `npm run dev` starts a local MongoDB container when one is not already listening at `MONGODB_URI`, then starts the API and web app. The named Docker volume keeps MongoDB data when the container stops.

1. Copy `.env.example` to `.env` in this project root.
2. Start the app:

   ```sh
   npm install
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000). The API health check is at [http://localhost:4000/api/health](http://localhost:4000/api/health).

`npm run db:up` starts the local database by itself; `npm run db:down` stops its container while preserving the data volume. To use MongoDB Atlas or another MongoDB deployment, set `MONGODB_URI` in `.env`; the development script then uses that deployment instead of starting Docker. `MONGODB_DB_NAME` selects the database and defaults to `virallens`.

For a production build, run `npm run build`, then `npm start` with a reachable MongoDB deployment and the appropriate `WEB_ORIGIN`. The included Compose service binds MongoDB to `127.0.0.1` for local development and has no database user configured. Use database authentication, TLS, network restrictions, managed secrets, backups, and a security review before production use.

## Hosted frontend (Vercel)

Deploy `apps/web` as a Next.js project. In Vercel, set the public build-time variable:

```env
NEXT_PUBLIC_API_URL=https://virallens-585z.onrender.com
```

The deployed Render API is also the production default. Development uses `http://localhost:4000` unless overridden. For a local production build, set `NEXT_PUBLIC_API_URL=http://localhost:4000` before building the web app. Set the Render API's `WEB_ORIGIN` to the final Vercel frontend origin (or a comma-separated list including the local origin). Do not append `/api/health` to the API base URL.

## MongoDB data model and access control

The API connects through MongoDB's official Node.js driver and creates these collections and indexes at startup:

- **`users`** stores normalized email, display name, bcrypt password hash, account status, and timestamps. A unique index prevents duplicate emails regardless of case.
- **`auth_sessions`** stores a SHA-256 hash of a random session token, owner, expiry, revocation time, and last use. The raw token is returned only at sign-in. Each protected request checks that the session is unexpired and not revoked, and that its user account is active. A TTL index cleans expired sessions in the background; the API still checks expiry itself.
- **`documents`** stores metadata and the owning user ID.
- **`chunks`** stores extracted passages with owner and document IDs, page number when available, text, and (when enabled) a 1,536-dimensional embedding vector and model version. The API requests a MongoDB Vector Search index with owner/document prefilters at startup.

Document list, chat, upload, and deletion queries all include the authenticated owner ID. Selecting a document owned by another account is rejected. New uploads retain only extracted text and metadata in MongoDB, not original binary files; this avoids dependence on Render’s ephemeral filesystem and minimizes stored data. Legacy private originals remain locally until replaced or deleted. Originals cannot be downloaded from this Q&A app. MongoDB owns account credentials, session state, document metadata, and the indexed passage text.

## Product behavior

- Create an account and sign in. Passwords are hashed with bcrypt; sessions are stored and revocable in MongoDB.
- Upload PDF, DOCX, TXT, and Markdown files (20 MB each; up to 25 per account). PDF pages are indexed separately so answers can point to page numbers. DOCX/TXT/MD passages are cited by document and excerpt.
- Ask across the whole library or choose specific files. With `OPENROUTER_API_KEY` and embeddings enabled, passages and questions use OpenAI-compatible embeddings at 1,536 dimensions; MongoDB Atlas Vector Search retrieves semantic matches, which are fused with lexical matches using reciprocal-rank fusion. Results remain filtered to the authenticated owner and selected documents.
- Retrieved excerpts are sent to the pinned Meta Muse Ember 1.1 free model on OpenRouter for a cited answer. Google providers are explicitly excluded. Without a provider key, chat uses conservative lexical extractive answers. When Atlas Vector Search is unavailable, stored compatible vectors are ranked locally by cosine similarity (no re-embedding required). If no vectors exist, lexical retrieval remains available. Embedding failures do not block uploads. OpenRouter embeddings are billed by input token; the free chat model has provider rate limits.
- For a free deployment, set `EMBEDDINGS_ENABLED=false` with a free OpenRouter chat model. This disables all embedding requests (including backfill) while preserving lexical search, citations and AI answer generation. Existing passages are not embedded automatically. After configuring a provider key and enabling the vector index, run `npm run embeddings:backfill --workspace apps/api` to add vectors to passages already in MongoDB. This sends those passage texts to the configured embeddings provider and may incur usage charges.
- Replace a document from the library (or upload the same filename and confirm). A new revision is indexed before an atomic metadata swap. Only active-revision passages are searched; the stable document ID preserves selection. The old revision is cleaned up after publication. Existing unversioned documents remain readable, and new duplicates are rejected. A chat request whose documents change mid-generation must be retried.
- Delete a document to remove its metadata and indexed passages, plus any legacy original file. The account deletion endpoint revokes sessions and removes the account's documents and extracted text.

## Decisions and trade-offs

- **Hybrid retrieval:** Corpus-aware typo correction (including adjacent transposition), BM25 lexical ranking, and semantic candidates are fused. Stored-vector cosine ranking also runs on regular local MongoDB. Candidate ranking is not proof of support; the answer must be validated against the selected documents.
- **Grounded answers:** The model returns short verbatim evidence, not unsupported prose. Exact excerpts and citation indices are checked before display. Direct definitions, explicit FAQ entries and some factual questions work locally. A failed generation retries once with smaller context; an initial no-support response can retry with more candidates. Unverified answers never inherit arbitrary citations.
- **Private-by-account:** each protected request verifies a database session and active account. Data lookups are scoped to that user. This is a local MVP, not a security-reviewed multi-tenant cloud service.
- **Text PDFs only:** scanned/image-only PDFs need OCR, which is surfaced as an explicit limitation.
- **Simple infrastructure:** MongoDB stores the user and indexed document data. Original file retention is intentionally omitted for new uploads. Cloud object storage, email verification, password recovery, malware scanning, and audit logs are not included.

## Demo and offline regression tests

- Open the app with an empty library and choose **Try a fictional sample document**. This uploads the bundled fictional workplace guide through the normal ingestion route; no special-case answers are injected. If embeddings are enabled, uploading embeds the sample; asking questions can call the configured chat provider.
- Try the suggested notice-period and carryover questions, inspect their citations, then ask the unsupported CEO salary question. See `DEMO_SCRIPT.md` for a complete walkthrough.
- Run `npm test` for mocked-provider and local retrieval regressions. Optionally include the real LLD guide: `RAG_TEST_PDF="/path/to/LLD Interview Study Guide.pdf" npm test`.
- The LLD guide supports Singleton (page 4) and the Strategy question (page 3), but does not define scalability.
- Run `npm run build` for the API and web production builds. If Turbopack cannot create a local worker port in a restricted environment, `npm --workspace apps/web run build -- --webpack` is an alternative.

## Versioning and deployment checks

- In Library, use the replace icon on a file or upload a same-name revision. Confirm the replacement. Ask the same question again and verify the new citation. The previous text is no longer eligible for retrieval.
- The health endpoint reports the Render commit hash when available so you can distinguish an older deployed build from local code.
- Free Render cold starts can delay the initial request; the frontend preserves a saved session on transient errors and offers retry instead of signing out.
- To run the extended handbook regression, set `RAG_TEST_HANDBOOK="/path/to/Northstar_Labs_Fictional_Handbook.pdf"` alongside `RAG_TEST_PDF` and run `npm test`.

## Biggest risks

1. Retrieval can miss relevant language, and a language model can overstate weak evidence. Check citations before acting.
2. A machine administrator can access stored MongoDB data and legacy uploaded files. Use protected storage, backups, TLS, and a security review before handling sensitive production documents.
3. A process crash during staging or cleanup may leave orphaned indexed data; revisions prevent stale text from being queried. A production deployment should add transactions or a cleanup job, quotas, and integration tests.
4. API calls can incur provider charges. Set provider-side usage limits and keep keys out of the repository.

## Project map

- `apps/web` — Next.js app and interface.
- `apps/api` — Express API, MongoDB connection, authentication, parsing, retrieval, and generation.
- `apps/api/src/db.ts` — MongoDB connection, collection types, and standard/vector index creation.
- `apps/api/src/services/embeddings.ts` — OpenRouter and OpenAI embedding requests.
- `apps/api/src/services/rag.ts` — vector retrieval, lexical retrieval, fusion, and answer generation.
- `docker-compose.yml` — persistent local MongoDB service.
- `uploads/` — legacy original-file storage (new uploads retain only indexed text).
- `examples/fictional-workplace-guide.txt` — a clearly labeled demo document.
- `AI_SETUP.md` — AI configuration and development assistance notes.
- `DEMO_SCRIPT.md` — short walkthrough plan and voiceover.

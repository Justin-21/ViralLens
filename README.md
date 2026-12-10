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

For a production build, run `npm run build`, then `npm start` with a reachable MongoDB deployment and the appropriate `WEB_ORIGIN`. The included Compose service binds MongoDB to `127.0.0.1` for local development and has no database user configured. Use database authentication, TLS, network restrictions, managed secrets, backups, and durable private file storage before deployment.

## MongoDB data model and access control

The API connects through MongoDB's official Node.js driver and creates these collections and indexes at startup:

- **`users`** stores normalized email, display name, bcrypt password hash, account status, and timestamps. A unique index prevents duplicate emails regardless of case.
- **`auth_sessions`** stores a SHA-256 hash of a random session token, owner, expiry, revocation time, and last use. The raw token is returned only at sign-in. Each protected request checks that the session is unexpired and not revoked, and that its user account is active. A TTL index cleans expired sessions in the background; the API still checks expiry itself.
- **`documents`** stores metadata and the owning user ID.
- **`chunks`** stores extracted passages with both owner and document IDs, page number when available, and text.

Document list, chat, upload, and deletion queries all include the authenticated owner ID. Selecting a document owned by another account is rejected. Original files remain in the private `uploads/` directory; they are not served as static web files. MongoDB owns account credentials, session state, document metadata, and the indexed passage text.

## Product behavior

- Create an account and sign in. Passwords are hashed with bcrypt; sessions are stored and revocable in MongoDB.
- Upload PDF, DOCX, TXT, and Markdown files (20 MB each; up to 25 per account). PDF pages are indexed separately so answers can point to page numbers. DOCX/TXT/MD passages are cited by document and excerpt.
- Ask across the whole library or choose specific files. The API ranks passages locally and returns excerpts as evidence.
- With `OPENAI_API_KEY`, the top passages are sent to the Responses API for a concise answer with bracket citations. Without it, the app returns the strongest matching passages locally. Only retrieved excerpts are sent to the configured provider.
- Delete a document to remove its metadata, indexed passages, and original file. The account deletion endpoint revokes sessions and removes the account's documents and extracted text.

## Decisions and trade-offs

- **Retrieval before generation:** local lexical ranking makes the product usable without an API key. It can miss paraphrases; evaluate retrieval against a broader set before adding embeddings.
- **Grounded answers:** each answer includes filename, page when available, and excerpt. Verify consequential answers against the source document.
- **Private-by-account:** each protected request verifies a database session and active account. Data lookups are scoped to that user. This is a local MVP, not a security-reviewed multi-tenant cloud service.
- **Text PDFs only:** scanned/image-only PDFs need OCR, which is surfaced as an explicit limitation.
- **Simple infrastructure:** MongoDB stores the user and document data; uploaded originals use private local disk. Cloud object storage, file encryption, email verification, password recovery, malware scanning, and audit logs are not included.

## Biggest risks

1. Retrieval can miss relevant language, and a language model can overstate weak evidence. Check citations before acting.
2. A machine administrator can access the local MongoDB volume and uploaded files. Use protected storage, backups, TLS, and a security review before handling sensitive production documents.
3. API calls can incur provider charges. Set provider-side usage limits and keep keys out of the repository.

## Project map

- `apps/web` — Next.js app and interface.
- `apps/api` — Express API, MongoDB connection, authentication, parsing, retrieval, and generation.
- `apps/api/src/db.ts` — MongoDB connection, collection types, and index creation.
- `docker-compose.yml` — persistent local MongoDB service.
- `uploads/` — generated private originals (not served by the frontend).
- `examples/fictional-workplace-guide.txt` — a clearly labeled demo document.
- `AI_SETUP.md` — AI configuration and development assistance notes.
- `DEMO_SCRIPT.md` — short walkthrough plan and voiceover.

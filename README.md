# ViralLens — Chat with your documents

A private document workspace for asking plain-language questions and seeing the passages behind each answer. Built as a TypeScript Next.js frontend using Tailwind CSS 4 utility classes and custom component CSS, plus a TypeScript Express API.

## Run locally

**Requirements:** Node.js 22.18+ and npm. The app uses local SQLite and local file storage; no database service is needed.

1. Copy `.env.example` to `.env` in the project root.
2. Set `JWT_SECRET` to a long random value. `OPENAI_API_KEY` is optional. For a separately hosted frontend, provide `NEXT_PUBLIC_API_URL` in the frontend build environment.
3. From this folder, run:

   ```sh
   npm install
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000). The API health check is at [http://localhost:4000/api/health](http://localhost:4000/api/health).

To make a production build, run `npm run build`, then `npm start`. Set `NODE_ENV=production`, a strong `JWT_SECRET`, and the public `WEB_ORIGIN` before exposing the service. For a deployed setup, use durable private storage with backups and TLS; the included disk storage is intended for a single-server MVP.

## What it does

- Sign up and sign in with an email and password. Passwords are hashed with bcrypt; API sessions use signed bearer tokens.
- Upload PDF, DOCX, TXT, and Markdown files (20 MB each; up to 25 per account). PDF pages are indexed separately so source answers can point to page numbers. DOCX/TXT/MD passages are cited by document and excerpt.
- Ask across the whole library or choose specific files. The API ranks passages using local lexical retrieval and returns excerpts for evidence.
- With `OPENAI_API_KEY`, the top passages are sent to the Responses API to synthesize a concise answer with bracket citations. Without it, the app responds with the best matching passages locally. Excerpts are treated as untrusted input; the model is told to use them only as evidence.
- Delete a document to remove its stored file and indexed passages. Deleting the account removes its documents and extracted text from the local database.

## Decisions and trade-offs

- **Retrieval before generation:** lexical ranking makes the product runnable without an API key and keeps a simple, inspectable first version. It is less robust than embeddings for paraphrases; use a stronger vector index and evaluation set before broad deployment.
- **Grounded answers:** the model only sees a small set of retrieved passages. Each returned source shows its filename, page when available, and excerpt. Users should inspect those passages before acting on an answer.
- **Private-by-account:** each query and document operation is scoped to the authenticated account in SQL. Files live outside the web app's public directory. This is a local MVP, not a security-reviewed multi-tenant cloud service.
- **Text PDFs only:** scanned/image-only PDFs need OCR, which is deliberately not silently guessed. Unsupported formats and unreadable files receive an actionable error.
- **Simple infrastructure:** SQLite and private local files reduce setup friction. Horizontal scaling, cloud object storage, encryption-key management, email verification, password recovery, malware scanning, and audit logs are not included.

## Biggest risks

1. Retrieval can miss relevant language, and a language model can still overstate weak evidence. Keep citations visible and verify consequential answers against the original file.
2. A machine administrator can access the local database and uploaded files. Use protected storage, backups, TLS, a managed secret, and a security review before handling sensitive production documents.
3. The API key is used server-side and never sent to the browser, but API usage can incur provider charges. Set provider-side limits and rotate any exposed key.

## Project map

- `apps/web` — Next.js app and interface.
- `apps/api` — Express API, authentication, parsing, retrieval, and generation.
- `data/virallens.sqlite` — generated account, document metadata, and extracted passage store.
- `uploads/` — generated private originals (not served by the frontend).
- `examples/fictional-workplace-guide.txt` — a clearly labeled demo document for a first local run.
- `AI_SETUP.md` — AI configuration and development assistance notes.
- `DEMO_SCRIPT.md` — short walkthrough plan and voiceover.

# ViralLens — recording script (3 minutes 20 seconds)

The take-home requests a short product demo followed by the one engineering decision you would defend hardest. Use this as a teleprompter: read only the quoted narration; the screen instructions are cues. Approximate timings include clicks and a few seconds to show each result; trim waiting time rather than rushing.

## Before recording (off camera)

- Open the deployed frontend: https://web-amber-three-81.vercel.app. Verify the latest build is deployed, or use the local version at http://localhost:3000.
- Wake Render at https://virallens-585z.onrender.com/api/health and confirm database connectivity. Check whether embeddings are configured; mention only the actual configuration.
- Use a fresh demo account, with a password saved or typed off camera. Have these files ready in the upload dialog:
  - Northstar_Labs_Fictional_Handbook.pdf
  - LLD Interview Study Guide.pdf
  - /tmp/virallens-recording/v1/Recording_Policy.txt (equipment allowance INR 5,000)
  - /tmp/virallens-recording/v2/Recording_Policy.txt (equipment allowance INR 7,500)
- The two policy files are disposable fictional fixtures. If they are missing, make two text files named Recording_Policy.txt in separate folders, with the sentences “The annual equipment allowance is INR 5,000 per employee.” and “The annual equipment allowance is INR 7,500 per employee.” respectively.
- Rehearse the exact questions below. Verify actual answers, citations and scope. Do not expose credentials, passwords, API requests, tokens, real private documents or .env files.
- Record in landscape, preferably 1080p. On Mac, press Shift–Command–5 and select Record Selected Portion or Record Entire Screen; enable your microphone in Options. Turn notifications off. Keep the cursor steady and zoom the browser so text is readable.

## Timeline and narration

### 0:00–0:15 — Introduction
**Show:** Auth screen; pause briefly on ViralLens branding.

> Hi, I'm Harshit. This is ViralLens, a document question-and-answer application I built for the take-home. Instead of searching through long documents manually, users can ask questions and get answers backed by their own files.

### 0:15–0:35 — Account and upload
**Show:** Create a demo account or sign in (hide password), then upload the two PDFs and version 1 of Recording_Policy.txt. Open Library and wait for the files to show Ready.

> Each user has their own account and document library. I can upload multiple files, and the backend extracts and indexes their text while preserving page references. Once the files are ready, I can query them.

### 0:35–1:00 — Grounded answer with citation
**Show:** Open Chat. Keep All documents selected. Ask:
“How many annual leave days are allowed?”
Expected: 24 working days per calendar year, Northstar handbook page 2. Click the citation; leave the actual excerpt visible for a few seconds.

> I'll ask a question across my documents: how many annual leave days are allowed? The handbook says 24 working days per calendar year. The response includes a source, and I can open the cited passage on page two to independently verify the answer.

### 1:00–1:24 — Document selection and typo tolerance
**Show:** In Library, click Ask on LLD Interview Study Guide.pdf (or select only that file in the document picker). Ask:
“What is Singelton?”
Expected: Singleton pattern, page 4. Open citation.

> I can also restrict the search to a specific document. Here I've selected my design interview guide and intentionally misspelled Singleton. The retrieval still finds the correct concept, and the source points to page four of the selected guide.

### 1:24–1:43 — No unsupported answers
**Show:** Keep only the LLD guide selected. Ask the annual leave question again.
Expected: no supporting evidence, no citations.

> Now I'll ask the same annual leave question with only the interview guide selected. It doesn't contain that policy, so ViralLens does not borrow information from another file or invent an answer. It tells me there isn't enough evidence.

### 1:43–2:22 — Document replacement and deletion
**Show:** Library → Ask beside Recording_Policy.txt. Ask “What is the equipment allowance?” Expected INR 5,000. Return to Library → Replace document (refresh icon) → choose version 2 → confirm. Click Ask on the replaced file and repeat the question. Expected INR 7,500. Return to Library and delete only Recording_Policy.txt; confirm it disappears.

> Documents can change over time. This policy originally has an equipment allowance of five thousand rupees. I'll replace it with a newer version and ask again. Now the answer is seven thousand five hundred rupees, based on the active version rather than outdated text. I can also delete the document and remove its indexed content.

### 2:22–3:20 — Architecture, one decision and close
**Show:** Return to Chat. Leave a successful answer/citation or the clean workspace visible. Do not open .env, a database console, or developer tools.

> Under the hood, the frontend is built in Next.js and TypeScript, with an Express API and MongoDB. Documents are split into searchable passages, and retrieval ranks relevant text using keyword search, with vector search available when embeddings are configured. The answer model receives selected evidence, and the system verifies the returned citations.
>
> The one decision I would defend hardest is prioritizing grounded answers over fluent answers. When there is reliable evidence but the model is unavailable, the application can return a clearly labeled local answer. When evidence is insufficient, it abstains.
>
> The trade-off is that conservative retrieval may miss some valid answers, and scanned PDFs or complex table layouts are still limitations. I'd rather make that limitation visible than present an unsupported answer confidently.
>
> That's ViralLens: upload, ask, verify, and manage your documents in one workspace. Thank you for watching.

## Question reference

| Document scope | Exact question | Expected evidence |
| --- | --- | --- |
| All documents | How many annual leave days are allowed? | 24 working days per calendar year; handbook p. 2 |
| LLD guide only | What is Singelton? | Singleton; guide p. 4 |
| LLD guide only | How many annual leave days are allowed? | No evidence and no citations |
| Recording_Policy.txt only, v1 | What is the equipment allowance? | INR 5,000 |
| Recording_Policy.txt only, v2 | What is the equipment allowance? | INR 7,500 |
| Optional: Northstar handbook only | What is scalibility? | Increasing workload; handbook p. 5 |
| Optional: LLD guide only | Which pattern lets me swap algorithms at runtime? | Strategy pattern; guide p. 3 |

## If something goes wrong

- If a model fails and the interface shows Local answer, explain that it is a verified local excerpt, not AI-generated text. If no evidence is shown, don't pretend the answer succeeded.
- If a request or upload is slow, cut only the dead waiting time. Keep the real answer and its citation visible.
- For a shorter recording, show replacement and deletion as a quick montage and omit optional questions. The most important parts are grounded answers, scope, no evidence, and the decision you would defend.
- Do not claim full OCR, perfect citation verification, complete privacy from external providers, or perfect retrieval. Account-level scoping is not a guarantee that configured model providers never receive selected passages.

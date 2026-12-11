# ViralLens — recording script (about 2 minutes 30 seconds)

## Before recording

- Open the live frontend: https://web-amber-three-81.vercel.app.
- Wake the free Render instance by visiting https://virallens-585z.onrender.com/api/health. Confirm the database is connected and embeddingsConfigured is false.
- Use a fresh demo account and fictional/non-sensitive documents. Prepare Northstar_Labs_Fictional_Handbook.pdf and LLD Interview Study Guide.pdf. Do not show passwords, tokens, developer tools, database credentials, or API keys.
- Rehearse the questions and verify the actual returned citations. The free deployment uses BM25/lexical retrieval and optional OpenRouter generation, with paid embeddings disabled. If a model fails, honestly show the labeled local answer.

## Screen-by-screen walkthrough

| Time | What to show |
| --- | --- |
| 0:00–0:12 | Open the deployed homepage, introduce yourself and the project. |
| 0:12–0:26 | Create/sign into your demo account; show the empty library or workspace. |
| 0:26–0:48 | Upload the Northstar handbook and LLD guide; show the ready files in Library. |
| 0:48–1:06 | Select Northstar only; ask “How many annual leave days are allowed?” Open the citation (24 working days, page 2). |
| 1:06–1:26 | Select LLD only; ask “What is Singelton?” Open the citation (Singleton, page 4). |
| 1:26–1:43 | Keep LLD selected; ask “How many annual leave days are allowed?” Show the no-support result to demonstrate document scope. |
| 1:43–1:57 | Return to Library; delete a disposable demo document, confirm it disappears. |
| 1:57–2:30 | Return to chat; explain the engineering decision and trade-offs, then close. |

## Voiceover (read naturally)

Hi, I'm Harshit, and this is ViralLens, my document question-and-answer application. The goal is simple: let a user find an answer in their own documents and see exactly where it came from.

After signing in, I can upload PDFs, Word files, or text files. The backend extracts readable content into chunks and keeps document ownership and page references in MongoDB.

Here I'm selecting the fictional Northstar handbook. I'll ask how many annual leave days are allowed. The answer is 24 working days per calendar year, with a citation pointing to page two. I can open that citation to verify the passage myself.

Next, I'll switch to the LLD interview guide and deliberately misspell Singleton. ViralLens recognizes the typo using the document vocabulary and retrieves the definition on page four.

Now I'll ask the annual leave question while only the LLD guide is selected. The document doesn't contain that policy, so the application returns no supporting evidence instead of using another file or inventing an answer.

I can manage my files from the library and delete a document along with its indexed text.

The decision I'd defend hardest is grounding over fluency. I rank document passages using BM25 and, when configured, vector retrieval. The AI is constrained to the retrieved evidence, and its citations are validated against actual text. If generation fails, a verified local answer can still be returned, otherwise the app abstains. The deployed free version uses lexical retrieval with paid embeddings off. This trades some semantic recall for lower cost and predictable behavior.

That's ViralLens. Thank you for watching.

## Recording notes

- If the API is cold, wake it before recording to avoid waiting on camera.
- Show only the final supported answer and its real citation; never hide a refusal or claim AI generated a local answer.
- Use the app's document picker to switch scope, not a new upload for every question.
- Do not claim exhaustive correctness, OCR support, or production-grade durability: new uploads retain only indexed text and metadata in Atlas, while legacy originals on free Render storage may be lost on restart.
- Record in landscape at 1080p, zoom to a readable size, and keep the video between 2 and 3 minutes. The assignment asks for a short demo plus the decision you would defend hardest.

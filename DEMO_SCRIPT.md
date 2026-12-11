# ViralLens demo walkthrough (90 seconds)

**Before recording:** start the app with `npm run dev`, use a fresh demo account, and keep credentials and personal documents off-screen. The fictional workplace guide is bundled in the app; the sample uses the ordinary upload and retrieval pipeline. The demo works even without an AI key for the shown questions.

| Time | Screen/action | Voiceover |
| --- | --- | --- |
| 0:00–0:12 | Sign in; show empty library and click **Try a fictional sample document** | "ViralLens turns your document library into a grounded question-and-answer workspace." |
| 0:12–0:30 | Ask **How much notice do I need for five working days off?** | "The answer is ten business days, based on the policy. Open the source card to inspect the evidence." |
| 0:30–0:45 | Ask **How many hours of unused paid time off can I carry over?** | "The answer is 40 hours; the citation shows the exact source text." |
| 0:45–0:58 | Ask **What is the CEO salary?** | "The document doesn't answer this, so ViralLens refuses instead of inventing a number or citing unrelated text." |
| 0:58–1:15 | Upload LLD guide if available; choose only that document; ask **What is Singelton?** | "Corpus-aware spelling correction retrieves Singleton on page 4. Scope limits retrieval to the selected file." |
| 1:15–1:30 | Show source page and status badge; optionally ask **Which pattern lets me swap algorithms at runtime?** | "Hybrid retrieval combines BM25 and vector search. It validates exact excerpts; local answers and provider failures are explicitly labeled." |

Expected evidence:
- Five-day absence: ten business days of notice.
- Carryover: up to 40 hours.
- CEO salary: no source, no invented answer.
- LLD Singleton: page 4; Strategy: page 3; scalability: not defined.

**Recording checklist:** use fictional files; show the source card, unsupported state and document scope. Do not show secrets. If OpenRouter is unavailable, the deterministic local answers and fallback status remain useful. No external provider calls are required for the automated tests (`npm test`).

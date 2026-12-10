# AI prompt and review record

This project was created with AI coding assistance for planning and drafting the interface, TypeScript API, retrieval flow, and supporting documentation. The implementation was checked against the assignment's stated stack and product requirements.

The runtime model instruction is recorded in `AI_SETUP.md`. It limits answers to retrieved excerpts, treats document text as untrusted input, asks for bracket citations, and instructs the model to acknowledge missing evidence.

Review note: PDF parsing needed page-level collection so citations could retain page numbers. The implementation stores each parsed PDF page as separately attributed passages. Scanned PDFs remain unsupported and are surfaced as an explicit limitation rather than being presented as indexed text.

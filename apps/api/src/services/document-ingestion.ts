import mammoth from "mammoth";
import pdf from "pdf-parse";

function splitChunks(text: string, max = 1050, overlap = 140) {
  const cleaned = text.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (!cleaned) return [];
  const paragraphs = cleaned.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const result: string[] = [];
  let current = "";
  for (const paragraph of paragraphs) {
    const pieces = paragraph.match(/[^\n]{1,850}(?:\s|$)|\S{1,850}/g) || [paragraph];
    for (const piece of pieces) {
      const next = current ? `${current}\n${piece}` : piece;
      if (next.length > max && current) {
        result.push(current.trim());
        current = `${current.slice(-overlap).replace(/^\S*\s+/, "")}\n${piece}`;
      } else current = next;
    }
  }
  if (current.trim()) result.push(current.trim());
  return result;
}

export async function extractDocument(file: Express.Multer.File) {
  const ext = file.originalname.toLowerCase().split(".").pop();
  if (ext === "pdf") {
    const pages = new Map<number, string>();
    // pdf-parse's bundled PDF.js expects Uint8Array semantics. Node Buffers
    // override slice/constructor behavior and can produce parse errors.
    const bytes = Uint8Array.from(file.buffer) as unknown as Buffer;
    const parsed = await pdf(bytes, {
      pagerender: async (page: { pageNumber: number; getTextContent: (options?: object) => Promise<{ items: Array<{ str?: string; hasEOL?: boolean }> }> }) => {
        const text = (await page.getTextContent({ normalizeWhitespace: true })).items
          .map((item) => `${item.str || ""}${item.hasEOL ? "\n" : " "}`)
          .join("")
          .replace(/\s+\n/g, "\n")
          .trim();
        pages.set(page.pageNumber, text);
        return text;
      },
    });
    // pdf-parse swallows individual page failures. Reject partial parsing
    // rather than silently shift page numbers or publish an incomplete index.
    if (pages.size !== parsed.numpages) throw new Error("Some PDF pages could not be read.");
    const chunks: Array<{ content: string; pageNumber: number | null }> = [...pages.entries()]
      .sort(([a], [b]) => a - b)
      .flatMap(([pageNumber, text]) => splitChunks(text).map((content) => ({ content, pageNumber })));
    return { chunks, pageCount: parsed.numpages };
  }
  if (ext === "docx") {
    const parsed = await mammoth.extractRawText({ buffer: file.buffer });
    return {
      chunks: splitChunks(parsed.value).map((content) => ({ content, pageNumber: null })),
      pageCount: null,
    };
  }
  return {
    chunks: splitChunks(file.buffer.toString("utf8")).map((content) => ({ content, pageNumber: null })),
    pageCount: null,
  };
}

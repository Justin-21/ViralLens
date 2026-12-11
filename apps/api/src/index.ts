import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import { mkdir } from "node:fs/promises";
import { mongoClient, mongoDb } from "./db.js";
import { uploadDir } from "./config.js";
import authRouter, { accountRouter } from "./routes/auth.js";
import chatRouter from "./routes/chat.js";
import documentsRouter from "./routes/documents.js";

await mkdir(uploadDir, { recursive: true });

const app = express();
const PORT = Number(process.env.API_PORT || 4000);
const allowedOrigins = (process.env.WEB_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim());

app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: allowedOrigins, credentials: false }));
app.use(express.json({ limit: "32kb" }));
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
  authRouter,
);
app.use(
  "/api/chat",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
  chatRouter,
);
app.use("/api/documents", documentsRouter);
app.use("/api/account", accountRouter);

app.get("/api/health", async (_req, res) => {
  try {
    await mongoDb.command({ ping: 1 });
    const ai = process.env.OPENROUTER_API_KEY
      ? { provider: "OpenRouter", model: process.env.OPENROUTER_CHAT_MODEL || "meta/muse-ember-1.1:free" }
      : process.env.OPENAI_API_KEY
        ? { provider: "OpenAI", model: process.env.OPENAI_MODEL || "gpt-6-luna" }
        : null;
    const embeddings = process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY;
    return res.json({
      ok: true,
      service: "virallens-api",
      database: "connected",
      ai,
      embeddingsConfigured: Boolean(embeddings),
    });
  } catch {
    return res.status(503).json({ ok: false, service: "virallens-api", database: "unavailable" });
  }
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof multer.MulterError) {
    return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      error: error.code === "LIMIT_FILE_SIZE" ? "Files must be 20 MB or smaller." : "That file could not be uploaded.",
    });
  }
  const message = error instanceof Error ? error.message : "Unexpected server error.";
  console.error("API error:", message);
  return res.status(500).json({
    error: message.startsWith("Upload a PDF") ? message : "Something went wrong. Please try again.",
  });
});

const server = app.listen(PORT, () => console.log(`ViralLens API listening on http://localhost:${PORT}`));
function shutdown() {
  server.close(() => {
    void mongoClient.close().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

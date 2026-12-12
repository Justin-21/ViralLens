import { Router } from "express";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { chunks, documents, ObjectId, sessions, users, type UserRecord } from "../db.js";
import { listDocuments } from "../services/document-library.js";
import { uploadDir } from "../config.js";
import { asAuthRequest, auth } from "../middleware/auth.js";

const router = Router();
const SESSION_TTL_DAYS = 7;
const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
const registerSchema = z.object({
  name: z.string().trim().min(2).max(70),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128).refine(value => Buffer.byteLength(value, "utf8") <= 72, "Password must be 72 UTF-8 bytes or fewer."),
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});
const dummyPasswordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 12);

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function isDuplicateKeyError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

function publicUser(user: UserRecord) {
  return { id: user._id.toHexString(), name: user.name, email: user.email };
}

async function createSession(user: UserRecord) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  await sessions.insertOne({
    _id: new ObjectId(),
    userId: user._id,
    tokenHash: tokenDigest(token),
    createdAt: now,
    lastUsedAt: now,
    expiresAt,
    revokedAt: null,
  });
  return { token, user: publicUser(user), expiresAt: expiresAt.toISOString() };
}

router.post("/register", async (req, res, next) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Check your details and try again." });
  }
  const name = parsed.data.name;
  const email = parsed.data.email.toLowerCase();
  const now = new Date();
  const user: UserRecord = {
    _id: new ObjectId(),
    name,
    email,
    emailNormalized: email,
    passwordHash: await bcrypt.hash(parsed.data.password, 12),
    status: "active",
    createdAt: now,
    updatedAt: now,
  };
  try {
    await users.insertOne(user);
    return res.status(201).json({ ...await createSession(user), documents: [] });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      await users.deleteOne({ _id: user._id }).catch(() => undefined);
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    await sessions.deleteMany({ userId: user._id }).catch(() => undefined);
    await users.deleteOne({ _id: user._id }).catch(() => undefined);
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter a valid email and password." });
  try {
    const email = parsed.data.email.toLowerCase();
    const user = await users.findOne({ emailNormalized: email });
    const validPassword = await bcrypt.compare(parsed.data.password, user?.passwordHash || dummyPasswordHash);
    if (!user || user.status !== "active" || !validPassword) {
      return res.status(401).json({ error: "That email and password do not match." });
    }
    const library = await listDocuments(user._id);
    return res.json({ ...await createSession(user), documents: library });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", auth, async (req, res, next) => {
  try {
    const { userId } = asAuthRequest(req).auth;
    const user = await users.findOne({ _id: userId, status: "active" });
    return user ? res.json({ user: publicUser(user) }) : res.status(404).json({ error: "Account not found." });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", auth, async (req, res, next) => {
  try {
    const { sessionId } = asAuthRequest(req).auth;
    await sessions.updateOne({ _id: sessionId, revokedAt: null }, { $set: { revokedAt: new Date() } });
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

export const accountRouter = Router();
accountRouter.delete("/", auth, async (req, res, next) => {
  const { userId } = asAuthRequest(req).auth;
  const now = new Date();
  try {
    const marked = await users.updateOne(
      { _id: userId, status: "active" },
      { $set: { status: "deleting", updatedAt: now } },
    );
    if (!marked.modifiedCount) return res.status(404).json({ error: "Account not found." });
    await sessions.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: now } });
    const ownedDocuments = await documents.find({ userId }).toArray();
    await chunks.deleteMany({ userId });
    await documents.deleteMany({ userId });
    await Promise.all(ownedDocuments.map((document) =>
      document.storageKey ? unlink(path.join(uploadDir, path.basename(document.storageKey))).catch(() => undefined) : Promise.resolve(),
    ));
    await users.deleteOne({ _id: userId });
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

export default router;

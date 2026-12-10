import { createHash } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { ObjectId, sessions, users } from "../db.js";

export interface AuthContext {
  userId: ObjectId;
  sessionId: ObjectId;
}

interface AuthRequest extends Request {
  auth: AuthContext;
}

export function asAuthRequest(req: Request) {
  return req as AuthRequest;
}

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export const auth = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.header("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return res.status(401).json({ error: "Sign in to continue." });
  try {
    const now = new Date();
    const session = await sessions.findOne({
      tokenHash: tokenDigest(token),
      revokedAt: null,
      expiresAt: { $gt: now },
    });
    if (!session) return res.status(401).json({ error: "Your session expired. Please sign in again." });
    const user = await users.findOne(
      { _id: session.userId, status: "active" },
      { projection: { _id: 1 } },
    );
    if (!user) {
      await sessions.updateOne({ _id: session._id }, { $set: { revokedAt: now } });
      return res.status(401).json({ error: "This account is no longer active. Please sign in again." });
    }
    await sessions.updateOne(
      { _id: session._id, revokedAt: null, expiresAt: { $gt: now } },
      { $set: { lastUsedAt: now } },
    );
    asAuthRequest(req).auth = { userId: session.userId, sessionId: session._id };
    return next();
  } catch (error) {
    return next(error);
  }
};

import { randomBytes, randomUUID, createHash } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { Session } from "./session.model.js";
import { env } from "../../config/env.js";
import AppError from "../../utils/AppError.js";

const key = new TextEncoder().encode(env.jwtSecret);
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const invalid = () =>
  new AppError(401, "UNAUTHENTICATED", "Please log in again");

export async function issueTokens(
  userId,
  familyId = randomUUID(),
  expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
) {
  const refreshToken = randomBytes(32).toString("hex");
  await Session.create({
    userId,
    familyId,
    expiresAt,
    tokenHash: sha256(refreshToken),
  });

  const accessToken = await new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(key);

  return { accessToken, refreshToken, expiresAt };
}

export async function rotate(token = "") {
  const tokenHash = sha256(token);
  // Atomic: only one request can use a token
  const session = await Session.findOneAndUpdate(
    {
      tokenHash,
      usedAt: null,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    { usedAt: new Date() },
  );
  if (!session) {
    await revoke(token);
    throw invalid();
  }
  return issueTokens(session.userId, session.familyId, session.expiresAt);
}

export async function revoke(token = "") {
  const session = await Session.findOne({ tokenHash: sha256(token) });
  if (session) {
    await Session.updateMany(
      { familyId: session.familyId },
      { revokedAt: new Date() },
    );
  }
}

export async function verifyAccess(token) {
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return payload.sub;
  } catch {
    throw invalid();
  }
}

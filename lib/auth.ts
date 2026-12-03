import crypto from "crypto";
import fs from "fs/promises";
import { cookies, headers } from "next/headers";
import path from "path";
import { createJsonStore } from "./json-store";
import { findUserById, type SafeUser } from "./users";

export const SESSION_COOKIE_NAME = "abc_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

interface StoredSession {
  id: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

interface SessionTokenPayload {
  sid: string;
  uid: string;
  exp: number;
}

const SESSIONS_FILE_PATH = path.join(process.cwd(), "data", "sessions.json");
const SECRET_FILE_PATH = path.join(process.cwd(), "data", ".auth-secret");

const sessionsStore = createJsonStore<StoredSession[]>(SESSIONS_FILE_PATH, []);

let cachedSecret: string | null = null;

async function getAuthSecret(): Promise<string> {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  if (cachedSecret) {
    return cachedSecret;
  }

  await fs.mkdir(path.dirname(SECRET_FILE_PATH), { recursive: true });
  try {
    const existing = (await fs.readFile(SECRET_FILE_PATH, "utf-8")).trim();
    if (existing.length >= 32) {
      cachedSecret = existing;
      return existing;
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }

  const generated = crypto.randomBytes(32).toString("hex");
  await fs.writeFile(SECRET_FILE_PATH, `${generated}\n`, { encoding: "utf-8", mode: 0o600 });
  cachedSecret = generated;
  return generated;
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

function encodeToken(payload: SessionTokenPayload, secret: string): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token: string, secret: string): SessionTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [encodedPayload, providedSignature] = parts;
  if (!encodedPayload || !providedSignature) {
    return null;
  }

  const expectedSignature = signPayload(encodedPayload, secret);
  const providedBuf = Buffer.from(providedSignature, "utf-8");
  const expectedBuf = Buffer.from(expectedSignature, "utf-8");
  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf-8"),
    ) as SessionTokenPayload;
    if (!decoded.sid || !decoded.uid || typeof decoded.exp !== "number") {
      return null;
    }
    if (Date.now() >= decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const secret = await getAuthSecret();
  const now = Date.now();
  const expiresAtMs = now + SESSION_TTL_SECONDS * 1000;
  const sessionId = crypto.randomUUID();

  const newSession: StoredSession = {
    id: sessionId,
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(expiresAtMs).toISOString(),
  };

  await sessionsStore.update((sessions) => {
    const active = sessions.filter((session) => Date.parse(session.expiresAt) > now);
    return {
      data: [...active, newSession],
      result: undefined,
    };
  });

  const token = encodeToken(
    {
      sid: sessionId,
      uid: userId,
      exp: expiresAtMs,
    },
    secret,
  );

  return { token, expiresAt: new Date(expiresAtMs) };
}

async function isHttpsRequest(): Promise<boolean> {
  const headerStore = await headers();
  const forwardedProto = headerStore.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0]?.trim() === "https";
  }
  const origin = headerStore.get("origin") ?? headerStore.get("referer");
  if (origin) {
    return origin.startsWith("https://");
  }
  return false;
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  const secure = await isHttpsRequest();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    secure,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const secure = await isHttpsRequest();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure,
  });
}

export async function invalidateSessionByToken(token: string): Promise<void> {
  const secret = await getAuthSecret();
  const payload = verifyToken(token, secret);
  if (!payload) {
    return;
  }

  const now = Date.now();
  await sessionsStore.update((sessions) => ({
    data: sessions.filter(
      (session) => session.id !== payload.sid && Date.parse(session.expiresAt) > now,
    ),
    result: undefined,
  }));
}

export async function invalidateUserSessions(
  targetUserId: string,
  preserveSessionId?: string,
): Promise<void> {
  const now = Date.now();
  await sessionsStore.update((sessions) => ({
    data: sessions.filter((session) => {
      if (preserveSessionId && session.id === preserveSessionId) {
        return Date.parse(session.expiresAt) > now;
      }
      return session.userId !== targetUserId && Date.parse(session.expiresAt) > now;
    }),
    result: undefined,
  }));
}

export interface SessionContext {
  user: SafeUser;
  sessionId: string;
}

export async function getSessionContext(): Promise<SessionContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const secret = await getAuthSecret();
  const payload = verifyToken(token, secret);
  if (!payload) {
    return null;
  }

  const now = Date.now();
  const sessions = await sessionsStore.read();
  const activeSession = sessions.find(
    (session) =>
      session.id === payload.sid &&
      session.userId === payload.uid &&
      Date.parse(session.expiresAt) > now,
  );
  if (!activeSession) {
    return null;
  }

  const user = await findUserById(payload.uid);
  if (!user) {
    return null;
  }

  return { user, sessionId: activeSession.id };
}

export async function getSessionUser(): Promise<SafeUser | null> {
  const context = await getSessionContext();
  return context ? context.user : null;
}

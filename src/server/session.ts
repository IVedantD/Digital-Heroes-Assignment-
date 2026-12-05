import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

export const SESSION_COOKIE = "dh_session";

type SessionPayload = { id: string; role: "customer" | "admin"; exp: number };

function secret() {
  return process.env.SESSION_SECRET || "digital-heroes-dev-session";
}

export function signSession(user: { id: string; role: "customer" | "admin" }) {
  const payload = Buffer.from(
    JSON.stringify({ id: user.id, role: user.role, exp: Date.now() + 14 * 24 * 60 * 60 * 1000 } satisfies SessionPayload),
  ).toString("base64url");
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function readToken(token: string | undefined, now: number): SessionPayload | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as SessionPayload;
    if (!data.id || data.exp < now) return null;
    return data;
  } catch {
    return null;
  }
}

export async function readSession() {
  await connection();
  const jar = await cookies();
  return readToken(jar.get(SESSION_COOKIE)?.value, Date.now());
}

export function sessionCookie(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 14,
    },
  };
}

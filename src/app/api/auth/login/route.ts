import { NextResponse } from "next/server";
import { cloudLogin, enabled } from "@/server/cloud";
import { HttpError, jsonError } from "@/server/http";
import { loginUser } from "@/server/orders";
import { verifyPassword } from "@/server/passwords";
import { sessionCookie, signSession } from "@/server/session";


export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    if (enabled()) {
      const user = await cloudLogin(body.email?.trim() ?? "", body.password ?? "");
      const response = NextResponse.json({ user: { fullName: user.fullName, role: user.role } });
      const cookie = sessionCookie(signSession(user));
      response.cookies.set(cookie.name, cookie.value, cookie.options);
      return response;
    }
    const user = await loginUser(body.email?.trim() ?? "");
    if (!user || user.passwordHash.startsWith("oauth:") || !verifyPassword(body.password ?? "", user.passwordHash)) {
      throw new HttpError(401, "Email or password is wrong.");
    }
    const response = NextResponse.json({ user: { fullName: user.fullName, role: user.role } });
    const cookie = sessionCookie(signSession(user));
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch (error) {
    return jsonError(error);
  }
}

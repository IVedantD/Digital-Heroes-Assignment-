import { NextResponse } from "next/server";
import { checkEmail, checkName, checkNewPassword } from "@/lib/account-rules";
import { hashPassword } from "@/server/passwords";
import { registerUser } from "@/server/orders";
import { HttpError, jsonError } from "@/server/http";
import { sessionCookie, signSession } from "@/server/session";


export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string; fullName?: string };
    const email = body.email?.trim() ?? "";
    const password = body.password ?? "";
    const fullName = body.fullName?.trim() ?? "";
    const problem = checkName(fullName) || checkEmail(email) || checkNewPassword(password);
    if (problem) throw new HttpError(400, problem);
    const user = await registerUser({ email, password, fullName, passwordHash: hashPassword(password) });
    const response = NextResponse.json({ user: { fullName: user.fullName, role: user.role } });
    const cookie = sessionCookie(signSession(user));
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch (error) {
    return jsonError(error);
  }
}

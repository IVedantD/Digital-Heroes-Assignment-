import { NextResponse } from "next/server";
import { upsertOAuthUser } from "@/server/orders";
import { sessionCookie, signSession } from "@/server/session";
import { supabaseServer } from "@/server/supabase";


export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin;
  const code = url.searchParams.get("code");
  const supabase = await supabaseServer();
  if (!supabase || !code) return NextResponse.redirect(`${origin}/login?error=google`);
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  const email = data.user?.email;
  if (error || !email) return NextResponse.redirect(`${origin}/login?error=google`);
  const name = String(data.user?.user_metadata?.full_name || data.user?.user_metadata?.name || email);
  const user = await upsertOAuthUser(email, name, data.user?.id);
  const next = safeNext(request.headers.get("cookie"));
  const response = NextResponse.redirect(`${origin}${next}`);
  const cookie = sessionCookie(signSession(user));
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  response.cookies.set("dh_next", "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return response;
}

function safeNext(cookieHeader: string | null) {
  const part = cookieHeader?.split(";").map((item) => item.trim()).find((item) => item.startsWith("dh_next="));
  if (!part) return "/dashboard";
  try {
    const value = decodeURIComponent(part.slice("dh_next=".length));
    if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
    return value;
  } catch {
    return "/dashboard";
  }
}

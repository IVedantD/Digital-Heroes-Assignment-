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
  const response = NextResponse.redirect(`${origin}/dashboard`);
  const cookie = sessionCookie(signSession(user));
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}

import { NextResponse } from "next/server";
import { supabaseServer } from "@/server/supabase";


export async function GET(request: Request) {
  const supabase = await supabaseServer();
  if (!supabase) {
    return NextResponse.json(
      { error: "Google sign-in needs a new Supabase project. Email sign-in works without it." },
      { status: 400 },
    );
  }
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/api/auth/callback` },
  });
  if (error || !data.url) {
    return NextResponse.json({ error: error?.message || "Google sign-in did not start." }, { status: 400 });
  }
  const response = NextResponse.redirect(data.url);
  const next = new URL(request.url).searchParams.get("next");
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    response.cookies.set("dh_next", next, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 10,
    });
  }
  return response;
}

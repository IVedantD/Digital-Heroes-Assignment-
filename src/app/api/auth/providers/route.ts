import { NextResponse } from "next/server";
import { stripeConfigured, supabaseConfigured } from "@/server/supabase";

export async function GET() {
  return NextResponse.json({ google: supabaseConfigured(), stripe: stripeConfigured() });
}

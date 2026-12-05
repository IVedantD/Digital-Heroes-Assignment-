import { NextResponse } from "next/server";
import Stripe from "stripe";
import { markPaid } from "@/server/orders";


export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin;
  const sessionId = url.searchParams.get("session_id");
  if (!sessionId || !process.env.STRIPE_SECRET_KEY) return NextResponse.redirect(`${origin}/dashboard`);
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const ref = session.metadata?.orderRef;
  if (session.payment_status === "paid" && ref) {
    const intent = typeof session.payment_intent === "string" ? session.payment_intent : undefined;
    await markPaid(ref, session.id, intent);
    return NextResponse.redirect(`${origin}/orders/${ref}?paid=1`);
  }
  return NextResponse.redirect(`${origin}/orders/${ref ?? ""}`);
}

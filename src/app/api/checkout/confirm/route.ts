import { after, NextResponse } from "next/server";
import Stripe from "stripe";
import { capturePayment, finalizePayment } from "@/server/orders";


export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin;
  const sessionId = url.searchParams.get("session_id");
  if (!sessionId || !process.env.STRIPE_SECRET_KEY) return NextResponse.redirect(`${origin}/dashboard`);
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const ref = session.metadata?.orderRef;
    if (session.payment_status === "paid" && ref) {
      const intent = typeof session.payment_intent === "string" ? session.payment_intent : undefined;
      try {
        await capturePayment(ref, session.id, intent);
      } catch (error) {
        console.error("capturePayment after Stripe paid", error);
      }
      after(() => {
        void finalizePayment(ref).catch((error) => console.error("finalizePayment", error));
      });
      return NextResponse.redirect(`${origin}/orders/${ref}?paid=1`);
    }
    return NextResponse.redirect(ref ? `${origin}/orders/${ref}` : `${origin}/dashboard`);
  } catch (error) {
    console.error("checkout confirm failed", error);
    return NextResponse.redirect(`${origin}/dashboard`);
  }
}

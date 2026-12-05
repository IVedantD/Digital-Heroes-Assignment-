import { NextResponse } from "next/server";
import Stripe from "stripe";
import { markPaid } from "@/server/orders";


export async function POST(request: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  const webhook = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !webhook) return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 400 });
  const stripe = new Stripe(secret);
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  const event = stripe.webhooks.constructEvent(await request.text(), signature, webhook);
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const ref = session.metadata?.orderRef;
    if (ref && session.payment_status === "paid") {
      const intent = typeof session.payment_intent === "string" ? session.payment_intent : undefined;
      await markPaid(ref, session.id, intent);
    }
  }
  return NextResponse.json({ received: true });
}

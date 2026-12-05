import { NextResponse } from "next/server";
import Stripe from "stripe";
import { HttpError, jsonError } from "@/server/http";
import { markPaid, orderForUser } from "@/server/orders";
import { readSession } from "@/server/session";
import { stripeConfigured } from "@/server/supabase";


export async function POST(request: Request) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    const body = (await request.json()) as { ref?: string };
    if (!body.ref) throw new HttpError(400, "Missing order.");
    const { order, user } = await orderForUser(body.ref, session.id, session.role);
    if (!user) throw new HttpError(404, "Customer not found.");
    if (order.status !== "quote") throw new HttpError(400, "This order is already paid.");

    if (!stripeConfigured()) {
      const paid = await markPaid(order.publicRef, `test_${order.publicRef}`);
      return NextResponse.json({ test: true, order: paid });
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "inr",
            unit_amount: order.totalMinor,
            product_data: { name: `${order.publicRef} · ${order.productSlug}` },
          },
        },
      ],
      success_url: `${origin}/api/checkout/confirm?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/orders/${order.publicRef}`,
      metadata: { orderRef: order.publicRef },
    });
    return NextResponse.json({ url: checkout.url });
  } catch (error) {
    return jsonError(error);
  }
}

import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { getOrderView, orderForUser } from "@/server/orders";
import { readSession } from "@/server/session";


export async function GET(_request: Request, context: { params: Promise<{ ref: string }> }) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    const { ref } = await context.params;
    await orderForUser(ref, session.id, session.role);
    return NextResponse.json({ order: await getOrderView(ref) });
  } catch (error) {
    return jsonError(error);
  }
}

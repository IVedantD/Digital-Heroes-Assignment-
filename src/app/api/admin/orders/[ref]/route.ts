import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { advanceOrder, archiveOrder } from "@/server/orders";
import { readSession } from "@/server/session";


export async function POST(request: Request, context: { params: Promise<{ ref: string }> }) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    if (session.role !== "admin") throw new HttpError(403, "Production staff only.");
    const { ref } = await context.params;
    const body = (await request.json()) as { action?: "advance" | "archive" };
    const order = body.action === "archive" ? await archiveOrder(ref) : await advanceOrder(ref);
    return NextResponse.json({ order });
  } catch (error) {
    return jsonError(error);
  }
}

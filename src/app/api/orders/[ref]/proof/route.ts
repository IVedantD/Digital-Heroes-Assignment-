import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { respondToProof } from "@/server/orders";
import { readSession } from "@/server/session";


export async function POST(request: Request, context: { params: Promise<{ ref: string }> }) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    const { ref } = await context.params;
    const body = (await request.json()) as { action?: "approve" | "changes"; note?: string };
    if (body.action !== "approve" && body.action !== "changes") throw new HttpError(400, "Unknown proof action.");
    const order = await respondToProof(session.id, session.role, ref, body.action, body.note?.slice(0, 500) ?? "");
    return NextResponse.json({ order });
  } catch (error) {
    return jsonError(error);
  }
}

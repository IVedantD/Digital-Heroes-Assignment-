import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { reorder } from "@/server/orders";
import { readSession } from "@/server/session";


export async function POST(_request: Request, context: { params: Promise<{ ref: string }> }) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    const { ref } = await context.params;
    const next = await reorder(session.id, ref);
    return NextResponse.json({ ref: next });
  } catch (error) {
    return jsonError(error);
  }
}

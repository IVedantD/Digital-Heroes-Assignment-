import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { designFor } from "@/server/orders";
import { readSession } from "@/server/session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    const { id } = await context.params;
    return NextResponse.json(await designFor(session.id, id));
  } catch (error) {
    return jsonError(error);
  }
}

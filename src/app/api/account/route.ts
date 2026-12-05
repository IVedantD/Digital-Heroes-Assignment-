import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { accountFor } from "@/server/orders";
import { readSession } from "@/server/session";


export async function GET() {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    return NextResponse.json(await accountFor(session.id));
  } catch (error) {
    return jsonError(error);
  }
}

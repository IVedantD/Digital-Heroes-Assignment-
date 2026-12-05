import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { adminBoard } from "@/server/orders";
import { readSession } from "@/server/session";


export async function GET() {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    if (session.role !== "admin") throw new HttpError(403, "Production staff only.");
    return NextResponse.json(await adminBoard());
  } catch (error) {
    return jsonError(error);
  }
}

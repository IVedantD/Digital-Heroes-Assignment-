import { NextResponse } from "next/server";
import { checkCompany, checkName, checkPhone } from "@/lib/account-rules";
import { HttpError, jsonError } from "@/server/http";
import { accountFor, updateProfile } from "@/server/orders";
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

export async function POST(request: Request) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    const body = (await request.json()) as { fullName?: string; companyName?: string; phone?: string };
    const fullName = body.fullName?.trim() ?? "";
    const companyName = body.companyName?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const problem = checkName(fullName) || checkCompany(companyName) || checkPhone(phone);
    if (problem) throw new HttpError(400, problem);
    await updateProfile(session.id, { fullName, companyName, phone });
    return NextResponse.json(await accountFor(session.id));
  } catch (error) {
    return jsonError(error);
  }
}

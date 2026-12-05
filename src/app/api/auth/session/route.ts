import { NextResponse } from "next/server";
import { userById } from "@/server/orders";
import { readSession } from "@/server/session";


export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ user: null });
  const user = await userById(session.id);
  if (!user) return NextResponse.json({ user: null });
  return NextResponse.json({
    user: { fullName: user.fullName, email: user.email, role: user.role, companyName: user.companyName },
  });
}

import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { createQuote } from "@/server/orders";
import { readSession } from "@/server/session";
import type { DesignElement } from "@/server/store";


export async function POST(request: Request) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    const body = (await request.json()) as {
      productSlug?: string;
      w?: number;
      h?: number;
      materialId?: string;
      qty?: number;
      elements?: DesignElement[];
      uploadName?: string;
      uploadPath?: string;
      csvText?: string;
      name?: string;
    };
    if (!body.productSlug) throw new HttpError(400, "Choose a product.");
    const created = await createQuote({
      userId: session.id,
      productSlug: body.productSlug,
      w: Number(body.w) || 0,
      h: Number(body.h) || 0,
      materialId: body.materialId || "",
      qty: Number(body.qty) || 1,
      elements: Array.isArray(body.elements) ? body.elements : [],
      uploadName: body.uploadName,
      uploadPath: body.uploadPath,
      csvText: body.csvText,
      name: body.name,
    });
    return NextResponse.json({ ref: created.order.publicRef });
  } catch (error) {
    return jsonError(error);
  }
}

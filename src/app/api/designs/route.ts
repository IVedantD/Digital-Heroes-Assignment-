import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { saveDesign } from "@/server/orders";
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
      elements?: DesignElement[];
      uploadName?: string;
      uploadPath?: string;
      csvText?: string;
      name?: string;
    };
    if (!body.productSlug) throw new HttpError(400, "Choose a product.");
    const saved = await saveDesign({
      userId: session.id,
      productSlug: body.productSlug,
      w: Number(body.w) || 0,
      h: Number(body.h) || 0,
      materialId: body.materialId || "",
      elements: Array.isArray(body.elements) ? body.elements : [],
      uploadName: body.uploadName,
      uploadPath: body.uploadPath,
      csvText: body.csvText,
      name: body.name,
    });
    return NextResponse.json(saved);
  } catch (error) {
    return jsonError(error);
  }
}

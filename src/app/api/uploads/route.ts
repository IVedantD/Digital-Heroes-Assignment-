import { randomUUID } from "crypto";
import { writeFileSync } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { readSession } from "@/server/session";
import { filesDir } from "@/server/store";


const allowed = new Set(["pdf", "svg", "ai", "png", "csv"]);

export async function POST(request: Request) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(400, "Choose a file.");
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!allowed.has(ext)) throw new HttpError(400, "Upload a PDF, SVG, AI, PNG, or CSV file.");
    if (file.size > 8 * 1024 * 1024) throw new HttpError(400, "Files must be 8 MB or smaller.");
    const safe = `${randomUUID()}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    const text = ext === "csv" ? bytes.toString("utf8") : undefined;
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { supabaseAdmin } = await import("@/server/supabase");
      const admin = supabaseAdmin();
      if (!admin) throw new HttpError(500, "Supabase is not configured.");
      const objectPath = `${session.id}/${safe}`;
      const uploaded = await admin.storage.from("artwork").upload(objectPath, bytes, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });
      if (uploaded.error) throw new HttpError(500, uploaded.error.message);
      return NextResponse.json({ name: file.name, stored: objectPath, csvText: text });
    }
    writeFileSync(path.join(filesDir(), safe), bytes);
    return NextResponse.json({ name: file.name, stored: safe, csvText: text });
  } catch (error) {
    return jsonError(error);
  }
}

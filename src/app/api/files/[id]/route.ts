import { readFileSync } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { HttpError, jsonError } from "@/server/http";
import { fileForDownload } from "@/server/orders";
import { readSession } from "@/server/session";
import { filesDir } from "@/server/store";
import { supabaseAdmin } from "@/server/supabase";


const types: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  zip: "application/zip",
};

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await readSession();
    if (!session) throw new HttpError(401, "Sign in required.");
    const { id } = await context.params;
    const file = await fileForDownload(id, session.id, session.role);
    let raw: Buffer;
    if (file.bucket) {
      const admin = supabaseAdmin();
      if (!admin) throw new HttpError(500, "Supabase is not configured.");
      const downloaded = await admin.storage.from(file.bucket).download(file.relativePath);
      if (downloaded.error || !downloaded.data) throw new HttpError(404, "File not found.");
      raw = Buffer.from(await downloaded.data.arrayBuffer());
    } else {
      raw = readFileSync(path.join(filesDir(), file.relativePath));
    }
    const ext = file.filename.split(".").pop() ?? "pdf";
    return new NextResponse(new Uint8Array(raw), {
      headers: {
        "Content-Type": types[ext] ?? "application/octet-stream",
        "Content-Disposition": `attachment; filename="${file.filename}"`,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}

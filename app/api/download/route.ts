import { NextRequest, NextResponse } from "next/server";
import { safeFetchBuffer, checkRateLimit, UrlGuardError } from "@/lib/urlGuard";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  if (!checkRateLimit(req, "download")) {
    return NextResponse.json({ error: "Terlalu banyak permintaan" }, { status: 429 });
  }
  try {
    const { url } = await req.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL wajib diisi" }, { status: 400 });
    }
    const { buffer, contentType } = await safeFetchBuffer(url, {
      maxBytes: 50 * 1024 * 1024,
      timeoutMs: 20000,
    });
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": "attachment",
      },
    });
  } catch (err) {
    const status = err instanceof UrlGuardError ? err.status : 500;
    const message = err instanceof UrlGuardError ? err.message : "Gagal mengunduh media";
    return NextResponse.json({ error: message }, { status });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { safeFetchBuffer, checkRateLimit, UrlGuardError } from "@/lib/urlGuard";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  const filename =
    req.nextUrl.searchParams.get("filename") || "instagram-media";
  if (!url) {
    return NextResponse.json({ error: "URL wajib" }, { status: 400 });
  }
  if (!checkRateLimit(req, "instagram-file")) {
    return NextResponse.json({ error: "Terlalu banyak permintaan" }, { status: 429 });
  }
  try {
    const { buffer, contentType } = await safeFetchBuffer(url, {
      maxBytes: 50 * 1024 * 1024,
      timeoutMs: 30000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Referer: "https://www.instagram.com/",
        Origin: "https://www.instagram.com",
      },
    });
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition":
          'attachment; filename="' +
          filename.replace(/[^\w.\-]+/g, "_") +
          '"',
      },
    });
  } catch (e) {
    const status = e instanceof UrlGuardError ? e.status : 500;
    const message = e instanceof UrlGuardError ? e.message : "Gagal unduh";
    return NextResponse.json({ error: message }, { status });
  }
}

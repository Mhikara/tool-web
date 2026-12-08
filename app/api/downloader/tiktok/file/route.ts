import { NextRequest } from "next/server";
import { fileCached, jsonError } from "@/lib/apiCache";
import { safeFetchBuffer, checkRateLimit, UrlGuardError } from "@/lib/urlGuard";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  const filename = req.nextUrl.searchParams.get("filename") || "file";

  if (!url) return jsonError("URL file wajib diisi", 400);

  if (!checkRateLimit(req, "tiktok-file")) return jsonError("Terlalu banyak permintaan", 429);
  try {
    const { buffer, contentType } = await safeFetchBuffer(url, {
      maxBytes: 50 * 1024 * 1024,
      timeoutMs: 30000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Referer: "https://www.tiktok.com/",
      },
    });

    return fileCached(new Uint8Array(buffer), contentType, filename, {
      maxAge: 3600,   // 1 jam di CDN
      swr: 86400,     // 24 jam stale-while-revalidate
    });
  } catch (err) {
    const status = err instanceof UrlGuardError ? err.status : 500;
    const message = err instanceof UrlGuardError ? err.message : "Gagal memproses file";
    return jsonError(message, status);
  }
}

import { NextResponse } from "next/server";
import { safeFetchBuffer, checkRateLimit, UrlGuardError } from "@/lib/urlGuard";

export async function GET(request) {
  if (!checkRateLimit(request, "proxy-gambar", 60)) {
    return NextResponse.json({ error: "Terlalu banyak permintaan" }, { status: 429 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get("url");
    if (!targetUrl) {
      return NextResponse.json(
        { error: "Parameter 'url' gambar tidak ditemukan." },
        { status: 400 }
      );
    }
    const { buffer, contentType } = await safeFetchBuffer(targetUrl, {
      maxBytes: 10 * 1024 * 1024,
      timeoutMs: 15000,
      contentTypePrefixes: ["image/"],
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "image/webp,image/apng,image/*,*/*;q=0.8",
      },
    });
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200",
      },
    });
  } catch (error) {
    const status = error instanceof UrlGuardError ? error.status : 500;
    const message =
      error instanceof UrlGuardError ? error.message : "Gagal memproses gambar target.";
    return NextResponse.json({ error: message }, { status });
  }
}

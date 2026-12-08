import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, safeFetchBuffer, UrlGuardError } from "@/lib/urlGuard";
import { isAllowedPageUrl, mediaFromOpenGraph, parseRedditJson, parseSoundCloudHtml } from "@/lib/publicMedia";

export const runtime = "nodejs";
export const maxDuration = 30;

const PAGE_HOSTS = ["reddit.com", "redd.it"];
const MEDIA_SUFFIXES = ["redd.it"];
const LABEL = "Reddit";
const MAX_BYTES = 50 * 1024 * 1024;
const UA = { "User-Agent": "Mozilla/5.0 (compatible; ToolWeb/1.0)" };

function fail(error: unknown, fallback: string) {
  if (error instanceof UrlGuardError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error("[reddit-downloader]", error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}

export async function POST(req: NextRequest) {
  try {
    if (!checkRateLimit(req, "reddit-downloader")) {
      return NextResponse.json({ error: "Terlalu banyak permintaan, coba lagi sebentar." }, { status: 429 });
    }
    const body = await req.json();
    const action = body?.action || "info";

    if (action === "download") {
      if (typeof body?.mediaUrl !== "string") return NextResponse.json({ error: "URL media tidak valid." }, { status: 400 });
      const { buffer, contentType } = await safeFetchBuffer(body.mediaUrl, {
        allowedSuffixes: MEDIA_SUFFIXES, maxBytes: MAX_BYTES, timeoutMs: 25000, headers: UA,
        contentTypePrefixes: ["video/", "image/", "audio/", "application/octet-stream"],
      });
      const ext = contentType.includes("mp4") ? "mp4" : contentType.includes("mpeg") || contentType.includes("mp3") ? "mp3" : contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : contentType.startsWith("audio/") ? "mp3" : contentType.startsWith("video/") ? "mp4" : "jpg";
      return new NextResponse(new Uint8Array(buffer), { status: 200, headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="reddit-media.${ext}"`,
        "Content-Length": String(buffer.length),
        "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
      }});
    }
    if (action !== "info") return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });

    const page = isAllowedPageUrl(body?.url, PAGE_HOSTS);
    if (!page) return NextResponse.json({ error: `Masukkan link ${LABEL} publik yang valid.` }, { status: 400 });

    const jsonUrl = new URL(page.pathname.replace(/\/$/, "") + ".json", page.origin);
    const { buffer } = await safeFetchBuffer(jsonUrl.toString(), { allowedSuffixes: ["reddit.com"], maxBytes: 2 * 1024 * 1024, timeoutMs: 15000, headers: UA, contentTypePrefixes: ["application/json", "text/"] });
    let parsed: unknown = null;
    try { parsed = JSON.parse(buffer.toString("utf8")); } catch { parsed = null; }
    const media = parseRedditJson(parsed);

    if (!media) return NextResponse.json({ error: `Media publik tidak ditemukan di link ${LABEL} ini. Platform mungkin memblokir akses atau kontennya tidak publik.` }, { status: 404 });
    return NextResponse.json({ success: true, ...media, sourceUrl: page.toString() });
  } catch (error) {
    return fail(error, `Gagal memproses link ${LABEL}.`);
  }
}

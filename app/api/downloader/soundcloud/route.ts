import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, safeFetchBuffer, UrlGuardError } from "@/lib/urlGuard";
import { extractSoundCloudPlayerUrl, parseSoundCloudUrl } from "@/lib/embed";

export const runtime = "nodejs";
export const maxDuration = 30;

// Penampil embed resmi SoundCloud lewat oEmbed publik (tanpa API key).
// Unduhan hanya tersedia bila pemilik track mengaktifkannya di SoundCloud;
// fitur ini menampilkan pemutar resmi + tautan asli.
export async function POST(req: NextRequest) {
  try {
    if (!checkRateLimit(req, "soundcloud-embed")) {
      return NextResponse.json({ error: "Terlalu banyak permintaan, coba lagi sebentar." }, { status: 429 });
    }
    const body = await req.json().catch(() => null);
    const action = body?.action || "info";
    if (action === "download") {
      return NextResponse.json(
        { error: "Unduhan langsung tidak tersedia di sini. Bila pemilik track mengaktifkan download, tombol unduh tersedia di halaman SoundCloud aslinya." },
        { status: 400 }
      );
    }
    if (action !== "info" && action !== "embed") {
      return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
    }
    const parsed = parseSoundCloudUrl(body?.url);
    if (!parsed) {
      return NextResponse.json(
        { error: "Masukkan link track/set SoundCloud publik yang valid (soundcloud.com/artis/judul)." },
        { status: 400 }
      );
    }
    const oembed = new URL("https://soundcloud.com/oembed");
    oembed.searchParams.set("format", "json");
    oembed.searchParams.set("url", parsed.sourceUrl);
    oembed.searchParams.set("maxheight", "166");
    let data: Record<string, unknown>;
    try {
      const { buffer } = await safeFetchBuffer(oembed.toString(), {
        allowedSuffixes: ["soundcloud.com"],
        maxBytes: 512 * 1024,
        timeoutMs: 15000,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; ToolWeb/1.0)" },
        contentTypePrefixes: ["application/json"],
      });
      data = JSON.parse(buffer.toString("utf8")) as Record<string, unknown>;
    } catch (error) {
      if (error instanceof UrlGuardError && error.status === 400) throw error;
      return NextResponse.json(
        { error: "Embed resmi tidak tersedia untuk link ini. Pastikan track publik dan embed diizinkan pemiliknya." },
        { status: 404 }
      );
    }
    const playerUrl = extractSoundCloudPlayerUrl(data.html);
    if (!playerUrl) {
      return NextResponse.json(
        { error: "Pemutar embed SoundCloud tidak ditemukan untuk link ini." },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      title: typeof data.title === "string" ? data.title : "SoundCloud",
      author: typeof data.author_name === "string" ? data.author_name : null,
      thumbnail: typeof data.thumbnail_url === "string" ? data.thumbnail_url : null,
      embedUrl: playerUrl,
      sourceUrl: parsed.sourceUrl,
      note: "Diputar lewat pemutar embed resmi SoundCloud. Unduhan hanya tersedia bila pemilik track mengaktifkannya di SoundCloud.",
    });
  } catch (error) {
    if (error instanceof UrlGuardError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[soundcloud-embed]", error);
    return NextResponse.json({ error: "Gagal memproses link SoundCloud." }, { status: 500 });
  }
}

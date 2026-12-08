import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, safeFetchBuffer, UrlGuardError } from "@/lib/urlGuard";
import {
  parseSpotifyEmbedHtml,
  parseSpotifyOEmbed,
  parseSpotifyTrackId,
  type SpotifyTrackInfo,
} from "@/lib/spotify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const UA = { "User-Agent": "Mozilla/5.0 (compatible; ToolWeb/1.0)" };
const MEDIA_SUFFIXES = ["scdn.co", "spotifycdn.com"];
const MAX_PREVIEW_BYTES = 10 * 1024 * 1024;

type SpotifyApiTrack = {
  id?: string;
  name?: string;
  artists?: { name?: string }[];
  album?: { name?: string; images?: { url?: string }[] };
  duration_ms?: number;
  preview_url?: string | null;
  external_urls?: { spotify?: string };
};

async function trackFromLink(id: string): Promise<SpotifyTrackInfo | null> {
  try {
    const { buffer } = await safeFetchBuffer(
      `https://open.spotify.com/embed/track/${id}`,
      {
        allowedSuffixes: ["open.spotify.com"],
        maxBytes: 2 * 1024 * 1024,
        timeoutMs: 15000,
        headers: UA,
        contentTypePrefixes: ["text/html"],
      }
    );
    const track = parseSpotifyEmbedHtml(buffer.toString("utf8"), id);
    if (track) return track;
  } catch {
    // Lanjut ke oEmbed resmi di bawah.
  }

  const oembedUrl =
    "https://open.spotify.com/oembed?url=" +
    encodeURIComponent(`https://open.spotify.com/track/${id}`);
  const { buffer } = await safeFetchBuffer(oembedUrl, {
    allowedSuffixes: ["open.spotify.com"],
    maxBytes: 256 * 1024,
    timeoutMs: 15000,
    headers: UA,
    contentTypePrefixes: ["application/json"],
  });
  return parseSpotifyOEmbed(JSON.parse(buffer.toString("utf8")), id);
}

async function getSpotifyToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization:
        "Basic " +
        Buffer.from(`${clientId}:${clientSecret}`).toString("base64"),
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("SPOTIFY_AUTH_FAILED");
  const data = await response.json();
  if (typeof data.access_token !== "string") {
    throw new Error("SPOTIFY_INVALID_TOKEN");
  }
  return data.access_token;
}

async function searchTracks(query: string, token: string) {
  const searchUrl = new URL("https://api.spotify.com/v1/search");
  searchUrl.searchParams.set("q", query);
  searchUrl.searchParams.set("type", "track");
  searchUrl.searchParams.set("limit", "10");

  const response = await fetch(searchUrl.toString(), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(
      response.status === 429 ? "SPOTIFY_RATE_LIMIT" : "SPOTIFY_SEARCH_FAILED"
    );
  }
  const data: { tracks?: { items?: SpotifyApiTrack[] } } =
    await response.json();
  return (data.tracks?.items || []).map((track) => ({
    id: track.id,
    name: track.name,
    artist: (track.artists || []).map((a) => a.name).filter(Boolean).join(", "),
    album: track.album?.name || "",
    cover: track.album?.images?.[1]?.url || track.album?.images?.[0]?.url || null,
    duration: track.duration_ms || 0,
    previewUrl: track.preview_url || null,
    spotifyUrl: track.external_urls?.spotify || null,
  }));
}

export async function POST(req: NextRequest) {
  try {
    if (!checkRateLimit(req, "spotify-downloader")) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan, coba lagi sebentar." },
        { status: 429 }
      );
    }
    const body = await req.json().catch(() => null);
    const action = typeof body?.action === "string" ? body.action : "info";

    if (action === "download") {
      if (typeof body?.mediaUrl !== "string") {
        return NextResponse.json(
          { error: "URL preview tidak valid." },
          { status: 400 }
        );
      }
      const { buffer, contentType } = await safeFetchBuffer(body.mediaUrl, {
        allowedSuffixes: MEDIA_SUFFIXES,
        maxBytes: MAX_PREVIEW_BYTES,
        timeoutMs: 25000,
        headers: UA,
        contentTypePrefixes: ["audio/", "application/octet-stream"],
      });
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": contentType.startsWith("audio/")
            ? contentType
            : "audio/mpeg",
          "Content-Disposition":
            'attachment; filename="spotify-preview-30-detik.mp3"',
          "Content-Length": String(buffer.length),
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    if (action !== "info" && action !== "search") {
      return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
    }

    const input =
      typeof body?.url === "string"
        ? body.url.trim()
        : typeof body?.query === "string"
          ? body.query.trim()
          : "";
    if (!input) {
      return NextResponse.json(
        { error: "Tempel link track Spotify, atau masukkan judul lagu." },
        { status: 400 }
      );
    }
    if (input.length > 2048) {
      return NextResponse.json(
        { error: "Masukan terlalu panjang." },
        { status: 400 }
      );
    }

    // Link track selalu bisa diproses tanpa API key.
    const trackId = parseSpotifyTrackId(input);
    if (trackId) {
      const track = await trackFromLink(trackId);
      if (!track) {
        return NextResponse.json(
          {
            error:
              "Track Spotify tidak ditemukan atau tidak publik. Periksa link-nya lalu coba lagi.",
          },
          { status: 404 }
        );
      }
      return NextResponse.json({
        success: true,
        total: 1,
        tracks: [track],
        note: track.previewUrl
          ? "Yang bisa diunduh adalah preview resmi 30 detik dari Spotify, bukan lagu penuh."
          : "Spotify tidak menyediakan preview audio untuk track ini.",
      });
    }

    if (/spotify\.com|spotify:/i.test(input)) {
      return NextResponse.json(
        {
          error:
            "Link Spotify tidak valid. Tempel link track seperti https://open.spotify.com/track/...",
        },
        { status: 400 }
      );
    }

    // Kata kunci: pencarian hanya bila kredensial API tersedia.
    if (input.length > 150) {
      return NextResponse.json(
        { error: "Kata kunci maksimal 150 karakter." },
        { status: 400 }
      );
    }
    const token = await getSpotifyToken();
    if (!token) {
      return NextResponse.json(
        {
          error:
            "Pencarian judul belum aktif. Tempel link track Spotify (open.spotify.com/track/...) untuk mengambil preview-nya.",
        },
        { status: 400 }
      );
    }
    const tracks = await searchTracks(input, token);
    return NextResponse.json({ success: true, total: tracks.length, tracks });
  } catch (error) {
    if (error instanceof UrlGuardError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    const message = error instanceof Error ? error.message : undefined;
    console.error("[spotify]", message || "Unknown error");
    if (message === "SPOTIFY_RATE_LIMIT") {
      return NextResponse.json(
        { error: "Spotify sedang membatasi permintaan. Coba lagi sebentar." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Gagal memproses Spotify. Coba lagi sebentar." },
      { status: 502 }
    );
  }
}

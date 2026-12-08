// Parser Spotify publik tanpa API key: link track + halaman embed resmi.
// Hanya metadata dan preview audio resmi (30 detik) yang diambil.

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\\u0026/g, "&")
    .replace(/\\\//g, "/");
}

function openGraph(html: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /<meta[^>]+(?:property|name)=["']([^"']+)["'][^>]+content=["']([^"']*)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const key = m[1].toLowerCase();
    if (!out[key]) out[key] = decodeHtml(m[2]);
  }
  return out;
}

export type SpotifyTrackInfo = {
  id: string;
  name: string;
  artist: string;
  album: string;
  cover: string | null;
  duration: number;
  previewUrl: string | null;
  spotifyUrl: string;
};

const TRACK_ID = /^[A-Za-z0-9]{22}$/;

export function parseSpotifyTrackId(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const value = input.trim();
  if (!value || value.length > 2048) return null;

  const uri = value.match(/^spotify:track:([A-Za-z0-9]{22})$/);
  if (uri) return uri[1];

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  if (url.hostname.toLowerCase() !== "open.spotify.com") return null;

  const match = url.pathname.match(
    /^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?track\/([A-Za-z0-9]{22})\/?$/i
  );
  return match && TRACK_ID.test(match[1]) ? match[1] : null;
}

function isSpotifyCdnUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return (
      url.protocol === "https:" &&
      (host === "scdn.co" ||
        host.endsWith(".scdn.co") ||
        host === "spotifycdn.com" ||
        host.endsWith(".spotifycdn.com"))
    );
  } catch {
    return false;
  }
}

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : null;
}

// Cari objek entity track di dalam JSON __NEXT_DATA__ halaman embed.
function findEntity(node: unknown, depth = 0): JsonRecord | null {
  if (depth > 12) return null;
  const rec = asRecord(node);
  if (rec) {
    if (
      typeof rec.name === "string" &&
      (asRecord(rec.audioPreview) || Array.isArray(rec.artists) || asRecord(rec.coverArt))
    ) {
      return rec;
    }
    for (const value of Object.values(rec)) {
      const found = findEntity(value, depth + 1);
      if (found) return found;
    }
  } else if (Array.isArray(node)) {
    for (const value of node) {
      const found = findEntity(value, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function artistNames(entity: JsonRecord): string {
  if (!Array.isArray(entity.artists)) return "";
  return entity.artists
    .map((a) => {
      const rec = asRecord(a);
      return rec && typeof rec.name === "string" ? rec.name : "";
    })
    .filter(Boolean)
    .join(", ");
}

function coverUrl(entity: JsonRecord): string | null {
  const coverArt = asRecord(entity.coverArt);
  const sources = coverArt && Array.isArray(coverArt.sources) ? coverArt.sources : [];
  for (const source of sources) {
    const rec = asRecord(source);
    if (rec && isSpotifyCdnUrl(rec.url)) return rec.url;
  }
  const visual = asRecord(entity.visualIdentity);
  const image = visual && Array.isArray(visual.image) ? visual.image : [];
  for (const item of image) {
    const rec = asRecord(item);
    if (rec && isSpotifyCdnUrl(rec.url)) return rec.url;
  }
  return null;
}

export function parseSpotifyEmbedHtml(html: string, id: string): SpotifyTrackInfo | null {
  const base: SpotifyTrackInfo = {
    id,
    name: "Lagu Spotify",
    artist: "",
    album: "",
    cover: null,
    duration: 0,
    previewUrl: null,
    spotifyUrl: `https://open.spotify.com/track/${id}`,
  };

  const nextData = html.match(
    /<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i
  );
  if (nextData) {
    try {
      const entity = findEntity(JSON.parse(nextData[1]));
      if (entity) {
        const preview = asRecord(entity.audioPreview);
        return {
          ...base,
          name: typeof entity.name === "string" ? entity.name : base.name,
          artist: artistNames(entity),
          cover: coverUrl(entity),
          duration: typeof entity.duration === "number" ? entity.duration : 0,
          previewUrl: preview && isSpotifyCdnUrl(preview.url) ? preview.url : null,
        };
      }
    } catch {
      // Lanjut ke fallback metadata di bawah.
    }
  }

  const og = openGraph(html);
  const candidates = (html.match(/https:\/\/[^"'\\\s]+/gi) || []).map((u) =>
    decodeHtml(u)
  );
  const preview =
    candidates.find((u) => isSpotifyCdnUrl(u) && /mp3-preview/i.test(u)) || null;
  const cover =
    og["og:image"] && isSpotifyCdnUrl(og["og:image"]) ? og["og:image"] : null;
  if (!og["og:title"] && !preview) return null;
  return {
    ...base,
    name: og["og:title"] || base.name,
    cover,
    previewUrl: preview,
  };
}

export function parseSpotifyOEmbed(data: unknown, id: string): SpotifyTrackInfo | null {
  const rec = asRecord(data);
  if (!rec || typeof rec.title !== "string") return null;
  return {
    id,
    name: rec.title,
    artist: "",
    album: "",
    cover: isSpotifyCdnUrl(rec.thumbnail_url) ? rec.thumbnail_url : null,
    duration: 0,
    previewUrl: null,
    spotifyUrl: `https://open.spotify.com/track/${id}`,
  };
}

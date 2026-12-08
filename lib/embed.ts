// Validasi link publik untuk penampil embed resmi Instagram & SoundCloud.
// Hanya URL https pada domain resmi yang diterima; hasil embed selalu
// dibangun ulang dari kode/URL yang sudah dibersihkan, bukan HTML mentah.

export type InstagramEmbed = {
  type: "p" | "reel" | "tv";
  code: string;
  sourceUrl: string;
  embedUrl: string;
};

export function parseInstagramUrl(raw: unknown): InstagramEmbed | null {
  if (typeof raw !== "string" || raw.length > 2048) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (host !== "instagram.com" && host !== "www.instagram.com") return null;
  const match = url.pathname.match(/^\/(p|reel|reels|tv)\/([A-Za-z0-9_-]{5,64})\/?$/);
  if (!match) return null;
  const type = (match[1] === "reels" ? "reel" : match[1]) as InstagramEmbed["type"];
  const code = match[2];
  return {
    type,
    code,
    sourceUrl: `https://www.instagram.com/${type}/${code}/`,
    embedUrl: `https://www.instagram.com/${type}/${code}/embed/`,
  };
}

export type SoundCloudEmbed = {
  sourceUrl: string;
};

const SC_RESERVED = new Set([
  "discover", "stream", "upload", "you", "settings", "messages",
  "notifications", "search", "charts", "pages", "terms-of-use",
  "imprint", "jobs", "press", "mobile", "pro", "oembed", "connect",
]);

export function parseSoundCloudUrl(raw: unknown): SoundCloudEmbed | null {
  if (typeof raw !== "string" || raw.length > 2048) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (host !== "soundcloud.com" && host !== "www.soundcloud.com" && host !== "m.soundcloud.com") {
    return null;
  }
  // Track: /artist/track, set: /artist/sets/name. Slug huruf kecil, angka, strip.
  const match = url.pathname.match(
    /^\/([a-z0-9][a-z0-9_-]{0,63})\/(sets\/)?([a-z0-9][a-z0-9_-]{0,127})\/?$/
  );
  if (!match || SC_RESERVED.has(match[1])) return null;
  const path = match[2]
    ? `/${match[1]}/sets/${match[3]}`
    : `/${match[1]}/${match[3]}`;
  return { sourceUrl: `https://soundcloud.com${path}` };
}

// Ambil src iframe dari HTML oEmbed SoundCloud dan pastikan host-nya resmi.
export function extractSoundCloudPlayerUrl(html: unknown): string | null {
  if (typeof html !== "string" || html.length > 20000) return null;
  const match = html.match(/<iframe[^>]+src="([^"]+)"/i);
  if (!match) return null;
  let url: URL;
  try {
    url = new URL(match[1].replace(/&amp;/g, "&"));
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "w.soundcloud.com") {
    return null;
  }
  if (!url.pathname.startsWith("/player")) return null;
  return url.toString();
}

// Parser media publik untuk Facebook, Pinterest, Reddit, dan SoundCloud.
// Hanya membaca metadata halaman publik; tidak memakai token atau API key.

export type PublicMedia = {
  title: string;
  author?: string | null;
  thumbnail?: string | null;
  mediaUrl: string;
  mediaType: "video" | "image" | "audio";
};

export function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\\u0026/g, "&")
    .replace(/\\\//g, "/");
}

export function parseOpenGraph(html: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /<meta[^>]+(?:property|name)=["']([^"']+)["'][^>]+content=["']([^"']*)["'][^>]*>|<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']([^"']+)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const key = (m[1] || m[4] || "").toLowerCase();
    const val = decodeHtml(m[2] ?? m[3] ?? "");
    if (key && val && !out[key]) out[key] = val;
  }
  return out;
}

export function mediaFromOpenGraph(html: string, fallbackTitle: string): PublicMedia | null {
  const og = parseOpenGraph(html);
  const title = og["og:title"] || og["twitter:title"] || fallbackTitle;
  const thumbnail = og["og:image"] || og["twitter:image"] || null;
  const video = og["og:video:secure_url"] || og["og:video:url"] || og["og:video"] || og["twitter:player:stream"];
  if (video) return { title, thumbnail, mediaUrl: video, mediaType: "video" };
  if (thumbnail) return { title, thumbnail, mediaUrl: thumbnail, mediaType: "image" };
  return null;
}

type RedditPost = {
  title?: unknown;
  author?: unknown;
  thumbnail?: unknown;
  url?: unknown;
  url_overridden_by_dest?: unknown;
  media?: { reddit_video?: { fallback_url?: unknown } };
  secure_media?: { reddit_video?: { fallback_url?: unknown } };
};

export function parseRedditJson(data: unknown): PublicMedia | null {
  const post = (data as { data?: { children?: { data?: RedditPost }[] } }[] | null | undefined)?.[0]?.data?.children?.[0]?.data;
  if (!post) return null;
  const title = typeof post.title === "string" ? post.title : "Postingan Reddit";
  const author = typeof post.author === "string" ? post.author : null;
  const thumbnail = typeof post.thumbnail === "string" && post.thumbnail.startsWith("https://") ? post.thumbnail : null;
  const video = post.media?.reddit_video?.fallback_url || post.secure_media?.reddit_video?.fallback_url;
  if (typeof video === "string") return { title, author, thumbnail, mediaUrl: decodeHtml(video), mediaType: "video" };
  const image = typeof post.url_overridden_by_dest === "string" ? post.url_overridden_by_dest : post.url;
  if (typeof image === "string" && /\.(jpe?g|png|gif|webp)(\?|$)/i.test(image)) {
    return { title, author, thumbnail, mediaUrl: image, mediaType: "image" };
  }
  return null;
}

export function parseSoundCloudHtml(html: string): PublicMedia | null {
  const og = parseOpenGraph(html);
  const title = og["og:title"] || "Audio SoundCloud";
  const thumbnail = og["og:image"] || null;
  const candidates = html.match(/https:\/\/[^"'\\\s]+\.sndcdn\.com\/[^"'\\\s]+/gi) || [];
  const decoded = candidates.map((u) => decodeHtml(u));
  const stream = decoded.find((u) => /\.mp3(\?|$)/i.test(u) && /progressive|stream/i.test(u))
    || decoded.find((u) => /\.mp3(\?|$)/i.test(u));
  if (!stream) return null;
  return { title, thumbnail, mediaUrl: stream, mediaType: "audio" };
}

export function isAllowedPageUrl(raw: unknown, hosts: string[]): URL | null {
  if (typeof raw !== "string" || raw.length > 2048) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    return hosts.some((h) => host === h || host.endsWith("." + h)) ? url : null;
  } catch { return null; }
}

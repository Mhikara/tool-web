// Helper info & thumbnail resmi YouTube. Bukan unduhan video/audio:
// thumbnail diambil dari CDN resmi i.ytimg.com, pemutaran tetap embed resmi.

export type YoutubeThumbnail = {
  key: string;
  label: string;
  width: number;
  height: number;
  url: string;
};

const SIZES: Array<Omit<YoutubeThumbnail, "url">> = [
  { key: "default", label: "Kecil 120×90", width: 120, height: 90 },
  { key: "mqdefault", label: "Sedang 320×180", width: 320, height: 180 },
  { key: "hqdefault", label: "Besar 480×360", width: 480, height: 360 },
  { key: "sddefault", label: "SD 640×480", width: 640, height: 480 },
  { key: "maxresdefault", label: "HD 1280×720 (bila ada)", width: 1280, height: 720 },
];

export function isYoutubeId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{11}$/.test(id);
}

export function youtubeThumbnails(id: string): YoutubeThumbnail[] {
  if (!isYoutubeId(id)) return [];
  return SIZES.map((s) => ({
    ...s,
    url: `https://i.ytimg.com/vi/${id}/${s.key}.jpg`,
  }));
}

export function sanitizeFileName(title: string, fallback = "youtube-thumbnail"): string {
  const clean = title
    .normalize("NFKD")
    .replace(/[\\/:*?"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();
  return clean || fallback;
}

export function youtubeInfoText(info: {
  title?: string;
  channel?: string;
  id?: string;
}): string {
  const lines = [
    info.title || "YouTube video",
    info.channel ? `Channel: ${info.channel}` : null,
    info.id ? `https://www.youtube.com/watch?v=${info.id}` : null,
  ].filter(Boolean);
  return lines.join("\n");
}

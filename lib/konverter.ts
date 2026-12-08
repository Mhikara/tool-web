export const RESOLUTIONS = [144, 240, 360, 480, 720] as const;

export function availableResolutions(originalHeight: number): number[] {
  if (!originalHeight || originalHeight <= 0) return [...RESOLUTIONS];
  const list = RESOLUTIONS.filter((r) => r <= originalHeight);
  return list.length ? list : [Math.round(originalHeight)];
}

export function scaledSize(width: number, height: number, targetHeight: number) {
  const scale = Math.min(1, targetHeight / height);
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  return { width: even(width * scale), height: even(height * scale) };
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

export function pickMime(candidates: string[], isSupported: (m: string) => boolean): string {
  return candidates.find((m) => { try { return isSupported(m); } catch { return false; } }) || "";
}

export const VIDEO_MIMES = [
  'video/mp4;codecs="avc1.640028,mp4a.40.2"',
  "video/mp4",
  'video/webm;codecs="vp9,opus"',
  "video/webm",
];
export const AUDIO_MIMES = ["audio/mp4", "audio/mpeg", 'audio/webm;codecs="opus"', "audio/webm", "audio/ogg"];

export function extensionForMime(mime: string): string {
  if (mime.includes("mp4")) return "mp4";
  if (mime.includes("mpeg")) return "mp3";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}

export function outputName(original: string, mode: "video" | "audio", height: number, mime: string): string {
  const base = original.replace(/\.[^.]+$/, "").replace(/[^\w\- ]+/g, "").trim() || "video-saya";
  const suffix = mode === "video" ? `-${height}p` : "-audio";
  return `${base}${suffix}.${extensionForMime(mime)}`;
}

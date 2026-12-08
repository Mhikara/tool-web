// Validasi URL keluar untuk mencegah SSRF dan proxy terbuka.
// Semua endpoint yang mengambil URL dari pengguna wajib lewat modul ini.

export class UrlGuardError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

// Domain CDN media yang dipakai fitur downloader/proxy saat ini.
// Tambahkan domain baru hanya bila fitur memang membutuhkannya.
export const MEDIA_CDN_SUFFIXES = [
  "cdninstagram.com",
  "fbcdn.net",
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "muscdn.com",
  "akamaized.net",
  "googlevideo.com",
  "ytimg.com",
  "googleusercontent.com",
  "twimg.com",
  "spotifycdn.com",
  "scdn.co",
  "terabox.com",
  "nephobox.com",
  "freeterabox.com",
  "mirrobox.com",
  "momerybox.com",
  "tibibox.com",
  "1024terabox.com",
  "supabase.co",
  "pinimg.com",
  "redd.it",
  "sndcdn.com",
];

function isPrivateIp(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return true;
  if (h === "::1" || h.startsWith("fe80:") || h.startsWith("fc") || h.startsWith("fd")) return true;
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

export function validateOutboundUrl(
  raw: string,
  allowedSuffixes: string[] = MEDIA_CDN_SUFFIXES
): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UrlGuardError("URL tidak valid");
  }
  if (url.protocol !== "https:") {
    throw new UrlGuardError("Hanya URL https yang diizinkan");
  }
  if (url.username || url.password) {
    throw new UrlGuardError("URL dengan kredensial tidak diizinkan");
  }
  const host = url.hostname.toLowerCase();
  if (isPrivateIp(host)) {
    throw new UrlGuardError("Alamat tujuan tidak diizinkan");
  }
  const allowed = allowedSuffixes.some(
    (s) => host === s || host.endsWith("." + s)
  );
  if (!allowed) {
    throw new UrlGuardError("Domain sumber tidak didukung");
  }
  return url;
}

type SafeFetchOptions = {
  allowedSuffixes?: string[];
  maxBytes: number;
  timeoutMs?: number;
  headers?: Record<string, string>;
  contentTypePrefixes?: string[];
};

export async function safeFetchBuffer(
  rawUrl: string,
  opts: SafeFetchOptions
): Promise<{ buffer: Buffer; contentType: string; finalUrl: string }> {
  const timeoutMs = opts.timeoutMs ?? 15000;
  let current = validateOutboundUrl(rawUrl, opts.allowedSuffixes);

  for (let hop = 0; hop <= 3; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetch(current, {
        headers: opts.headers,
        redirect: "manual",
        signal: controller.signal,
      });
    } catch {
      throw new UrlGuardError("Gagal mengambil file sumber", 502);
    } finally {
      clearTimeout(timer);
    }

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc || hop === 3) throw new UrlGuardError("Redirect tidak valid", 502);
      current = validateOutboundUrl(new URL(loc, current).toString(), opts.allowedSuffixes);
      continue;
    }
    if (!res.ok) throw new UrlGuardError("Gagal mengambil file sumber", 502);

    const contentType = res.headers.get("content-type") || "application/octet-stream";
    if (
      opts.contentTypePrefixes &&
      !opts.contentTypePrefixes.some((p) => contentType.startsWith(p))
    ) {
      throw new UrlGuardError("Tipe konten tidak didukung", 415);
    }
    const declared = Number(res.headers.get("content-length") || 0);
    if (declared > opts.maxBytes) {
      throw new UrlGuardError("File terlalu besar", 413);
    }
    if (!res.body) throw new UrlGuardError("Respons kosong", 502);

    const chunks: Buffer[] = [];
    let total = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > opts.maxBytes) {
        await reader.cancel();
        throw new UrlGuardError("File terlalu besar", 413);
      }
      chunks.push(Buffer.from(value));
    }
    return { buffer: Buffer.concat(chunks), contentType, finalUrl: current.toString() };
  }
  throw new UrlGuardError("Terlalu banyak redirect", 502);
}

// Rate limit sederhana per IP di memori instance.
const hits = new Map<string, number[]>();
export function checkRateLimit(
  req: Request,
  bucket: string,
  limit = 30,
  windowMs = 60000
): boolean {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const key = bucket + ":" + ip;
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    hits.set(key, arr);
    return false;
  }
  arr.push(now);
  hits.set(key, arr);
  return true;
}

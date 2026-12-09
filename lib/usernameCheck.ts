// Cek keberadaan username milik sendiri di platform publik terbatas.
// URL dibangun server dari daftar tetap; pengguna tidak bisa memberi URL/host.
// Hasil tidak disimpan di mana pun. Username sama belum tentu milik orang sama.

export type UsernameStatus = "found" | "not_found" | "unknown";
export type UsernameResult = { platform: string; url: string; status: UsernameStatus };

export const USERNAME_PLATFORMS: { name: string; build: (u: string) => string }[] = [
  { name: "GitHub", build: (u) => `https://github.com/${u}` },
  { name: "TikTok", build: (u) => `https://www.tiktok.com/@${u}` },
  { name: "Instagram", build: (u) => `https://www.instagram.com/${u}/` },
  { name: "Threads", build: (u) => `https://www.threads.net/@${u}` },
  { name: "YouTube", build: (u) => `https://www.youtube.com/@${u}` },
  { name: "X", build: (u) => `https://x.com/${u}` },
  { name: "Reddit", build: (u) => `https://www.reddit.com/user/${u}/` },
  { name: "Pinterest", build: (u) => `https://www.pinterest.com/${u}/` },
];

export function normalizeUsername(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const u = raw.trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9._-]{2,30}$/.test(u)) return null;
  if (u.startsWith(".") || u.endsWith(".") || u.includes("..")) return null;
  return u;
}

export function statusFromHttp(code: number): UsernameStatus {
  if (code === 200) return "found";
  if (code === 404) return "not_found";
  return "unknown"; // 401/403/429/redirect dsb: platform memblokir, jangan diklaim
}

export async function checkUsername(
  username: string,
  fetchFn: typeof fetch = fetch
): Promise<UsernameResult[]> {
  return Promise.all(
    USERNAME_PLATFORMS.map(async (p) => {
      const url = p.build(encodeURIComponent(username));
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetchFn(url, {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
          headers: { "user-agent": "tool-web-username-check/1.0" },
        });
        return { platform: p.name, url, status: statusFromHttp(res.status) };
      } catch {
        return { platform: p.name, url, status: "unknown" as UsernameStatus };
      } finally {
        clearTimeout(timer);
      }
    })
  );
}

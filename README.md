# Tool Web — All Downloader

Aplikasi web downloader media publik berbasis Next.js 16, React 19,
TypeScript, dan Tailwind CSS 4, di-deploy ke Vercel (region Singapura).

## Fitur

Downloader untuk konten publik:

- X/Twitter, Instagram, TikTok, YouTube, Spotify, Terabox
- Facebook, Pinterest, Reddit, SoundCloud

Fitur lain: bypasser tautan, pemindaian virus, proxy gambar, dan
storage mirror.

## Keamanan

Semua URL yang diambil server divalidasi `lib/urlGuard.ts`:

- Hanya https dan domain CDN media yang dikenal (allowlist).
- Localhost, IP privat/loopback/link-local, dan URL berkredensial ditolak.
- Redirect divalidasi ulang (maksimal 3 kali).
- Batas ukuran: gambar 10 MB, download/mirror 50 MB.
- Timeout fetch keluar dan rate limit per IP.

## Menjalankan lokal

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## Pengujian

```bash
npm test
```

Test unit mencakup validasi URL (`tests/urlGuard.test.ts`) dan parser
metadata media publik (`tests/publicMedia.test.ts`).

## Struktur

- `app/` — halaman dan API route downloader
- `components/` — komponen antarmuka (Dashboard, ikon platform)
- `lib/` — daftar tools, validasi URL, cache API, storage
- `tests/` — test unit

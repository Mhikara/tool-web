# Tool Web — All Downloader

Aplikasi web downloader media publik berbasis Next.js 16, React 19,
TypeScript, dan Tailwind CSS 4, di-deploy ke Vercel (region Singapura).

## Fitur

Downloader untuk konten publik:

- X/Twitter, Instagram, TikTok, YouTube, Spotify, Terabox
- Facebook, Pinterest, Reddit, SoundCloud

Fitur lain: bypasser tautan, pemindaian virus, proxy gambar, dan
storage mirror.

## Chat AI (Claude / GPT)

Halaman `/ai-chat` menyediakan chat AI pilihan mode Claude atau GPT.
API key hanya dibaca server dari Environment Variables, tidak pernah
dikirim ke browser, dan riwayat chat tidak disimpan. Pasang di Vercel
(Production/Preview sesuai kebutuhan), jangan di kode atau chat:

- `ANTHROPIC_API_KEY` — untuk mode Claude (opsional `ANTHROPIC_MODEL`,
  bawaan `claude-sonnet-4-5`).
- `OPENAI_API_KEY` — untuk mode GPT (opsional `OPENAI_MODEL`,
  bawaan `gpt-4o-mini`).

Bila key belum dipasang, halaman menampilkan pesan jujur bahwa mode
tersebut belum dikonfigurasi. Pemakaian dibatasi 10 pesan/menit per IP.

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

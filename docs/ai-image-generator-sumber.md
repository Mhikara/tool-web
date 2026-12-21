# AI Image Generator — sumber, lisensi, dan env

Status: REVIEW lokal (branch `feat/ai-image-generator`), belum push/PR/merge/deploy.

## Kandidat GitHub yang diperiksa (2026-12-21)

| Repo | Lisensi | Keputusan |
|---|---|---|
| its3li/Imagio (commit 71edbf073ba767065fc750b75fe48a53d9651264) | MIT, Copyright (c) 2024 Ali Mahmoud | Pola diadaptasi dengan atribusi (lihat bawah). Repo archived, stack Vite, ada AdSense/Supabase/analytics yang TIDAK diambil. |
| clawnify/OpenStudio | MIT, Copyright (c) 2026 Clawnify | Tidak diambil: stack Preact/Hono/SQLite + node workflow terlalu besar untuk ditambah ke tool-web. |
| Anil-matcha/Open-Generative-AI | MIT | Tidak diambil: monorepo/Electron besar, pemasaran "uncensored/no content filters", butuh Muapi key. |
| tenngoxars/Imago | MIT | Tidak diambil: full-stack Supabase+Stripe+credit system, 1 commit, scope jauh lebih besar. |

Pemeriksaan Imagio: README, LICENSE, package.json, `api/generate.js`,
`src/services/imageService.ts`, `src/utils/storage.ts` dibaca tanpa
menjalankan script apa pun. Tidak ada secret tertanam; key dibaca dari env
server. Data keluar hanya ke Pollinations bila provider itu dipakai.
Dependensi repo itu tidak dipasang ke tool-web.

## Yang diadaptasi (MIT, atribusi Ali Mahmoud / its3li/Imagio)

- Pola provider Pollinations: prompt di-encode ke
  `image.pollinations.ai/prompt/...` dengan `seed`, `safe=true`,
  `nologo=true`, `private=true`, Authorization dari env server
  (`POLLINATIONS_API_KEY`, model opsional `POLLINATIONS_IMAGE_MODEL`,
  default `zimage`) — `app/api/image-generator/route.ts`.
- Pola riwayat lokal maks 12 gambar dengan fallback 6 saat storage penuh —
  `app/image-generator/page.tsx`.

Kode workspace, 50 mode, dan provider OpenAI ditulis untuk tool-web sendiri.

## Env yang perlu CEO pasang sendiri di Vercel (setelah Acc merge/deploy)

- `OPENAI_API_KEY` — untuk semua mode termasuk edit foto (model gambar
  opsional `OPENAI_IMAGE_MODEL`, default `gpt-image-1`). Key yang sama
  dengan rencana Chat AI PR #15.
- Atau `POLLINATIONS_API_KEY` — hanya mode buat gambar dari teks
  (Create/Design tanpa referensi), seed didukung provider ini.

Jangan kirim key lewat chat. Tanpa key, halaman menampilkan status
"belum tersedia" dan tidak membuat hasil simulasi.

## Dukungan Vercel

Route API `runtime = "nodejs"`, `maxDuration = 120` (mengikuti batas paket
Vercel), env server-only, tanpa filesystem persisten, upload dibatasi 3 MB
agar body JSON data-URL tetap di bawah batas request Vercel, riwayat/favorit
di localStorage perangkat pengguna, halaman responsif HP. Belum di-deploy;
deploy menunggu Acc CEO.

## Alur API langsung lewat Vercel (arahan CEO 2026-12-21)

Browser hanya memanggil route serverless tool-web sendiri
(`POST /api/image-generator` di Vercel). Route itulah yang membaca
Environment Variables Vercel server-only lalu memanggil provider AI;
API key tidak pernah masuk bundle browser, kode, log, atau chat, dan
tidak memakai variabel `NEXT_PUBLIC_*`.

Langkah CEO setelah Acc merge/deploy: buka proyek tool-web di Vercel →
Settings → Environment Variables → tambahkan `OPENAI_API_KEY`
(disaran­kan, semua mode) atau `POLLINATIONS_API_KEY` (teks→gambar saja)
untuk environment Production (dan Preview bila ingin menguji di preview)
→ redeploy. Model opsional: `OPENAI_IMAGE_MODEL` /
`POLLINATIONS_IMAGE_MODEL`. Jangan kirim nilai key lewat chat.

## Slot API key siap isi (arahan CEO 2026-12-21)

Slot kosong sudah disiapkan di `.env.example` (tanpa nilai rahasia):
`OPENAI_API_KEY`, `OPENAI_IMAGE_MODEL`, `POLLINATIONS_API_KEY`,
`POLLINATIONS_IMAGE_MODEL`. CEO tinggal mengisi nilainya nanti langsung
di Vercel Environment Variables, bukan di file itu dan bukan lewat chat.

`.gitignore` melindungi semua file `.env*` (termasuk `.env.local` untuk
pengembangan lokal) agar tidak ikut commit; hanya `.env.example` yang
kosong yang boleh dilacak git. Setelah CEO mengisi env di Vercel dan
redeploy (setelah Acc merge/deploy), mode AI aktif tanpa perubahan kode.

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  listDownloads,
  clearDownloads,
  type DownloadRecord,
} from "@/lib/localDownloadDb";
import { downloaderTools } from "@/lib/downloaderTools";
import PlatformIcon from "@/components/PlatformIcon";

function ToolCard({
  href,
  icon,
  title,
  desc,
  tag,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  tag: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-2xl bg-zinc-900/50 p-4 ring-1 ring-white/5 transition hover:bg-zinc-900 hover:ring-violet-500/30"
    >
      <span className="mb-3">{icon}</span>
      <span className="text-sm font-semibold text-zinc-100 group-hover:text-white">
        {title}
      </span>
      <span className="mt-1 line-clamp-2 flex-1 text-[12px] leading-relaxed text-zinc-500">
        {desc}
      </span>
      <span className="mt-3 w-fit rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-300">
        {tag}
      </span>
    </Link>
  );
}

// Alat berguna untuk kebutuhan sekarang (toko, konten, file sendiri).
// Premium Bypasser sengaja tidak ditampilkan: tidak berguna untuk toko/konten
// dan berisiko; rute /bypasser dibiarkan ada agar tautan lama tidak rusak,
// penghapusan total menunggu keputusan CEO. Lihat docs/audit-fitur-berguna.md.
const usefulTools = [
  {
    href: "/image-generator",
    icon: "🎨",
    title: "AI Image Generator",
    desc: "Buat gambar dari teks, foto jadi anime, edit dan perbaiki kualitas foto",
    tag: "AI GAMBAR",
  },
  {
    href: "/alat-toko-konten",
    icon: "🧾",
    title: "Alat Toko & Konten",
    desc: "Pesanan WhatsApp, struk, kompres gambar, engagement, zona waktu",
    tag: "TOKO/KONTEN",
  },
  {
    href: "/konverter",
    icon: "🎬",
    title: "Konverter File Saya",
    desc: "Ubah video milik sendiri ke 144-720p atau audio, proses di perangkat",
    tag: "MP4/WebM/Audio",
  },
  {
    href: "/cek-username",
    icon: "🔎",
    title: "Cek Username Saya",
    desc: "Periksa username milik sendiri di platform publik, hasil tidak disimpan",
    tag: "LACAK",
  },
  {
    href: "/kalkulator",
    icon: "🧮",
    title: "Kalkulator Kurs & Satuan",
    desc: "Konversi mata uang, satuan, dan diskon, proses di perangkat",
    tag: "KALKULATOR",
  },
  {
    href: "/alat-harian",
    icon: "🧰",
    title: "Alat Harian",
    desc: "Harga jual toko, teks/caption, password kuat, gaji prorata, dan hitung tanggal di perangkat",
    tag: "ALAT",
  },
];

export default function Dashboard() {
  const [history, setHistory] = useState<DownloadRecord[]>([]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setHistory(listDownloads()));
    return () => cancelAnimationFrame(frame);
  }, []);
  const [q, setQ] = useState("");

  const filteredDownloads = useMemo(() => {
    const query = q.trim().toLowerCase();

    if (!query) return downloaderTools;

    return downloaderTools.filter(
      (tool) =>
        tool.title.toLowerCase().includes(query) ||
        tool.description.toLowerCase().includes(query)
    );
  }, [q]);

  const filteredUseful = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return usefulTools;
    return usefulTools.filter(
      (tool) =>
        tool.title.toLowerCase().includes(query) ||
        tool.desc.toLowerCase().includes(query)
    );
  }, [q]);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#09090b]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-xs font-black shadow-lg shadow-violet-500/20">
            TW
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold leading-none">Tool Web</p>
            <p className="text-[10px] text-zinc-500">All Downloader</p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Online
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5">
        <div className="mb-5">
          <h1 className="mb-2 text-xl font-bold">Semua Downloader</h1>
          <p className="text-xs text-zinc-500">
            Pilih platform untuk mengunduh media.
          </p>
        </div>

        <div className="mb-6">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari alat atau platform..."
            className="w-full rounded-2xl border-0 bg-zinc-900/80 px-4 py-3 text-sm outline-none ring-1 ring-white/10 placeholder:text-zinc-600 focus:ring-violet-500/40"
          />
        </div>

        {filteredDownloads.length > 0 ? (
          <section className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Downloader
              </h2>
              <span className="text-[11px] text-zinc-600">
                {filteredDownloads.length} platform
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {filteredDownloads.map((tool) => (
                <ToolCard
                  key={tool.slug}
                  href={`/downloader/${tool.slug}`}
                  icon={<PlatformIcon slug={tool.slug} title={tool.title} />}
                  title={tool.title}
                  desc={tool.description}
                  tag={tool.tag}
                />
              ))}
            </div>
          </section>
        ) : (
          <p className="py-10 text-center text-sm text-zinc-500">
            Tidak ditemukan.
          </p>
        )}

        {filteredUseful.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Alat Berguna
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {filteredUseful.map((tool) => (
                <ToolCard key={tool.href} {...tool} />
              ))}
            </div>
          </section>
        )}

        <section className="mb-8 rounded-2xl bg-zinc-900/40 p-4 ring-1 ring-white/5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Riwayat download
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-zinc-600">
                {history.length}
              </span>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearDownloads();
                    setHistory([]);
                  }}
                  className="text-[11px] text-zinc-500 hover:text-zinc-300"
                >
                  Hapus
                </button>
              )}
            </div>
          </div>

          {history.length === 0 ? (
            <p className="text-center text-xs text-zinc-600">
              Belum ada riwayat di perangkat ini
            </p>
          ) : (
            <ul className="space-y-2">
              {history.slice(0, 8).map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl bg-black/20 px-3 py-2 text-xs"
                >
                  <p className="font-medium text-zinc-200">
                    {item.title || "Tanpa judul"}
                  </p>
                  <p className="text-zinc-600">
                    {item.platform} · {item.mediaType}
                    {item.quality ? " · " + item.quality : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="border-t border-white/5 py-8 text-center text-[11px] text-zinc-600">
          Tool Web · Downloader
        </footer>
      </main>
    </div>
  );
}

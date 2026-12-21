"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ASPECT_RATIOS,
  CATEGORIES,
  IMAGE_MODES,
  STYLE_PRESETS,
  enhancePromptLocal,
  type ImageMode,
} from "@/lib/imageGenerator";

const inputCls =
  "w-full rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-sm text-zinc-100 shadow-inner shadow-black/20 outline-none transition placeholder:text-zinc-600 hover:border-white/[0.14] focus:border-violet-400/60 focus:bg-white/[0.06] focus:ring-4 focus:ring-violet-500/15";
const labelCls =
  "mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500";
const btnCls =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-zinc-200 shadow-sm shadow-black/20 transition hover:-translate-y-px hover:border-violet-400/40 hover:bg-violet-500/15 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-500/25 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0";

interface HistoryItem {
  src: string;
  prompt: string;
  mode: string;
  favorite: boolean;
  at: number;
}

// Riwayat lokal maks 12 gambar (pola penyimpanan diadaptasi dari
// its3li/Imagio, MIT — lihat docs/ai-image-generator-sumber.md).
const HISTORY_KEY = "toolweb_image_generator_history";
function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as HistoryItem[]) : [];
  } catch {
    return [];
  }
}
function saveHistory(items: HistoryItem[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 12)));
  } catch {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 6)));
    } catch {
      localStorage.removeItem(HISTORY_KEY);
    }
  }
}

export default function ImageGeneratorPage() {
  const [category, setCategory] = useState("Create");
  const [mode, setMode] = useState<ImageMode>(IMAGE_MODES[0]);
  const [prompt, setPrompt] = useState("");
  const [negative, setNegative] = useState("");
  const [style, setStyle] = useState(STYLE_PRESETS[0]);
  const [ratio, setRatio] = useState<string>("1:1");
  const [count, setCount] = useState(1);
  const [seed, setSeed] = useState("");
  const [image, setImage] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [compare, setCompare] = useState(50);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setHistory(loadHistory()));
    fetch("/api/image-generator")
      .then((r) => r.json())
      .then((d) => setConfigured(Boolean(d.configured)))
      .catch(() => setConfigured(false));
    return () => cancelAnimationFrame(frame);
  }, []);

  const modes = useMemo(
    () => IMAGE_MODES.filter((m) => m.category === category),
    [category],
  );

  const onUpload = (file: File | undefined) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setStatus("Format gambar harus PNG, JPG, atau WebP.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setStatus("Gambar maksimal 3 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImage(String(reader.result));
      setStatus("Gambar referensi siap.");
    };
    reader.readAsDataURL(file);
  };

  const generate = async () => {
    setBusy(true);
    setStatus("Membuat gambar...");
    try {
      const res = await fetch("/api/image-generator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modeId: mode.id,
          prompt,
          negative,
          style,
          ratio,
          count,
          seed: seed === "" ? undefined : Number(seed),
          image: mode.needsImage ? image : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(data.error || "Gagal membuat gambar.");
        if (data.configured === false) setConfigured(false);
        return;
      }
      const images: string[] = data.images ?? [];
      setResults(images);
      setStatus(`Selesai: ${images.length} gambar (${mode.name}).`);
      const next = [
        ...images.map((src) => ({
          src,
          prompt,
          mode: mode.name,
          favorite: false,
          at: Date.now(),
        })),
        ...history,
      ].slice(0, 12);
      setHistory(next);
      saveHistory(next);
    } catch {
      setStatus("Gagal menghubungi server. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const toggleFavorite = (index: number) => {
    const next = history.map((item, i) =>
      i === index ? { ...item, favorite: !item.favorite } : item,
    );
    setHistory(next);
    saveHistory(next);
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#07070b] text-zinc-100">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(720px_420px_at_15%_-5%,rgba(139,92,246,0.28),transparent_65%),radial-gradient(640px_380px_at_90%_0%,rgba(217,70,239,0.16),transparent_60%),radial-gradient(560px_420px_at_50%_110%,rgba(34,211,238,0.10),transparent_65%)]" />
      <main className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 text-xs font-semibold text-zinc-300 backdrop-blur transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-500/25">
            <span aria-hidden>←</span> Kembali
          </Link>
          <span className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-200">
            AI Workspace
          </span>
        </div>

        <header className="mx-auto max-w-3xl pb-8 pt-10 text-center sm:pt-14">
          <div aria-hidden className="mx-auto mb-5 grid size-14 place-items-center rounded-[20px] border border-white/15 bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-2xl font-light text-white shadow-2xl shadow-violet-950/60">
            ✦
          </div>
          <h1 className="bg-gradient-to-r from-white via-violet-100 to-fuchsia-200 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
            AI Image Generator
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-zinc-400 sm:text-base">
            Satu workspace elegan untuk membuat gambar dari teks, mengubah foto
            jadi anime, kartun, atau 3D, mengedit, dan memperbaiki kualitas foto.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-[11px] font-medium text-zinc-400">
            {["50 mode kreatif", "7 kategori", "Riwayat di perangkat", "Fitur lama tetap ada"].map((item) => (
              <span key={item} className="rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 backdrop-blur">
                {item}
              </span>
            ))}
          </div>
        </header>

        {configured === false && (
          <div role="status" className="mx-auto mb-6 flex max-w-3xl gap-3 rounded-3xl border border-amber-300/20 bg-amber-400/[0.08] p-4 text-left shadow-xl shadow-black/20 backdrop-blur sm:p-5">
            <span aria-hidden className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-amber-300/15 text-sm text-amber-200">!</span>
            <p className="text-xs leading-6 text-amber-100/90 sm:text-sm">
              <strong className="font-semibold text-amber-50">Belum tersedia untuk membuat gambar.</strong>{" "}
              API key belum dipasang di Environment Variables server
              (OPENAI_API_KEY atau POLLINATIONS_API_KEY). Upload, prompt, dan
              riwayat lokal tetap bisa dipakai; tidak ada hasil simulasi.
            </p>
          </div>
        )}

        <nav aria-label="Kategori mode" className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
          <div className="mx-auto flex w-max max-w-full gap-1 rounded-full border border-white/[0.08] bg-zinc-950/60 p-1.5 shadow-xl shadow-black/25 backdrop-blur">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
                className={`min-h-11 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-500/30 ${
                  category === cat
                    ? "bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-950/50"
                    : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </nav>

        <div className="mt-5 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3">
          {modes.map((m) => {
            const active = mode.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(m)}
                className={`group relative min-h-28 overflow-hidden rounded-3xl border p-5 text-left backdrop-blur transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-500/30 motion-reduce:transform-none ${
                  active
                    ? "border-violet-300/50 bg-gradient-to-br from-violet-500/[0.22] via-fuchsia-500/[0.12] to-white/[0.04] shadow-2xl shadow-violet-950/40"
                    : "border-white/[0.07] bg-white/[0.035] shadow-lg shadow-black/20 hover:border-white/[0.16] hover:bg-white/[0.06]"
                }`}
              >
                <span aria-hidden className={`absolute right-4 top-4 grid size-6 place-items-center rounded-full border text-[11px] transition ${active ? "border-violet-200/60 bg-violet-400 text-white" : "border-white/10 text-transparent group-hover:border-white/25"}`}>
                  ✓
                </span>
                <span className="block pr-8 text-[15px] font-semibold tracking-tight text-white">{m.name}</span>
                <span className="mt-2 block text-xs leading-5 text-zinc-400">{m.desc}</span>
                {m.kind === "support" && (
                  <span className="mt-3 inline-flex rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-300/20">
                    Kontrol lokal di bawah
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <section className="mt-8 overflow-hidden rounded-[28px] border border-white/[0.08] bg-zinc-950/55 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <div className="border-b border-white/[0.07] bg-gradient-to-r from-white/[0.06] to-transparent px-5 py-5 sm:px-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">Workspace · {category}</p>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white">{mode.name}</h2>
            <p className="mt-1 text-sm leading-6 text-zinc-400">{mode.desc}</p>
          </div>

          <div className="grid gap-0 lg:grid-cols-5">
            <div className="p-5 sm:p-7 lg:col-span-3">
              <label htmlFor="image-prompt" className={labelCls}>Prompt / instruksi</label>
              <textarea
                id="image-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                placeholder="Contoh: kucing oranye memakai topi petani di sawah saat matahari terbit"
                className={`${inputCls} resize-y leading-6`}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={btnCls} onClick={() => setPrompt(enhancePromptLocal(prompt, style))}>
                  <span aria-hidden>✦</span> Prompt Enhancer (template lokal)
                </button>
                <button
                  type="button"
                  className={btnCls}
                  onClick={async () => {
                    await navigator.clipboard.writeText(prompt).catch(() => {});
                    setCopied(true);
                  }}
                >
                  {copied ? "✓ Prompt tersalin" : "Copy Prompt"}
                </button>
              </div>

              <label className={`${labelCls} mt-7`}>
                Upload Image{mode.needsImage ? " (wajib untuk mode ini)" : " (referensi, opsional)"}
              </label>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => onUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex min-h-24 w-full flex-col items-center justify-center gap-1.5 rounded-3xl border border-dashed border-white/15 bg-white/[0.025] px-5 py-5 text-center transition hover:border-violet-300/50 hover:bg-violet-500/[0.07] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-500/25"
              >
                <span aria-hidden className="grid size-10 place-items-center rounded-full bg-violet-500/15 text-lg text-violet-200 ring-1 ring-violet-300/25">↑</span>
                <span className="text-sm font-semibold text-zinc-100">Pilih gambar referensi</span>
                <span className="text-xs text-zinc-500">PNG, JPG, atau WebP · maksimal 3 MB</span>
              </button>

              <div className="mt-7 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
                <div className="min-[480px]:col-span-2">
                  <label htmlFor="negative-prompt" className={labelCls}>Negative Prompt</label>
                  <input id="negative-prompt" value={negative} onChange={(e) => setNegative(e.target.value)} placeholder="buram, teks acak" className={inputCls} />
                </div>
                <div>
                  <label htmlFor="style-preset" className={labelCls}>Style Preset</label>
                  <select id="style-preset" value={style} onChange={(e) => setStyle(e.target.value)} className={inputCls}>
                    {STYLE_PRESETS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="aspect-ratio" className={labelCls}>Aspect Ratio</label>
                  <select id="aspect-ratio" value={ratio} onChange={(e) => setRatio(e.target.value)} className={inputCls}>
                    {ASPECT_RATIOS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="image-count" className={labelCls}>Image Count (1-4)</label>
                  <input id="image-count" type="number" min={1} max={4} value={count} onChange={(e) => setCount(Number(e.target.value))} className={inputCls} />
                </div>
                <div>
                  <label htmlFor="seed-control" className={labelCls}>Seed Control (bila didukung model)</label>
                  <input id="seed-control" inputMode="numeric" value={seed} onChange={(e) => setSeed(e.target.value.replace(/[^0-9]/g, ""))} placeholder="opsional" className={inputCls} />
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={busy || mode.kind === "support"}
                  onClick={generate}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-violet-500 bg-[length:180%_100%] px-6 text-sm font-bold text-white shadow-xl shadow-violet-950/50 transition hover:bg-right hover:shadow-fuchsia-950/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-400/40 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span aria-hidden>{busy ? "…" : "✦"}</span>
                  {busy ? "Membuat..." : "Buat Gambar"}
                </button>
                <button type="button" disabled={busy || results.length === 0} onClick={generate} className={`${btnCls} min-h-12 px-6 text-sm`}>
                  Regenerate Image
                </button>
              </div>
              {mode.kind === "support" && (
                <p className="mt-3 text-xs leading-5 text-zinc-500">
                  Mode pendukung adalah kontrol workspace ini; pilih mode
                  Create/Transform/Edit/Enhance/Character/Design untuk membuat gambar.
                </p>
              )}
              {status && (
                <p role="status" className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.04] px-4 py-3 text-xs leading-5 text-zinc-300">
                  {status}
                </p>
              )}
            </div>

            <aside className="border-t border-white/[0.07] bg-black/25 p-5 sm:p-7 lg:col-span-2 lg:border-l lg:border-t-0">
              <div className="lg:sticky lg:top-6">
                <p className={labelCls}>Pratinjau</p>
                <div className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-[24px] border border-white/[0.08] bg-[radial-gradient(circle_at_50%_20%,rgba(139,92,246,0.22),transparent_55%),linear-gradient(160deg,rgba(255,255,255,0.06),rgba(255,255,255,0.015))] shadow-inner shadow-black/40">
                  {results[0] || image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={results[0] || image}
                      alt={results[0] ? `Hasil ${mode.name}` : "Gambar referensi"}
                      className="absolute inset-0 h-full w-full object-contain"
                    />
                  ) : (
                    <div className="max-w-56 px-6 text-center">
                      <div aria-hidden className="mx-auto grid size-16 place-items-center rounded-[22px] border border-white/10 bg-white/[0.05] text-2xl text-violet-200 shadow-xl shadow-black/30">✦</div>
                      <p className="mt-4 text-sm font-semibold text-zinc-200">Kanvas siap</p>
                      <p className="mt-1.5 text-xs leading-5 text-zinc-500">
                        Tulis prompt atau unggah gambar referensi. Hasil nyata akan tampil di sini.
                      </p>
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-zinc-200 backdrop-blur">
                    {ratio} · {style}
                  </span>
                </div>
                <p className="mt-3 text-center text-[11px] leading-5 text-zinc-600">
                  {results[0] ? "Menampilkan hasil terbaru" : image ? "Menampilkan gambar referensi" : "Belum ada gambar"}
                </p>
              </div>
            </aside>
          </div>
        </section>

        {results.length > 0 && (
          <section className="mt-10">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">Galeri hasil</p>
                <h2 className="mt-1 text-xl font-bold tracking-tight">Hasil</h2>
              </div>
              <span className="text-xs text-zinc-500">{results.length} gambar</span>
            </div>
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
              {results.map((src, i) => (
                <figure key={i} className="overflow-hidden rounded-[24px] border border-white/[0.08] bg-white/[0.035] p-2 shadow-xl shadow-black/25 backdrop-blur">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`Hasil ${mode.name} ${i + 1}`} className="w-full rounded-[18px]" />
                  <figcaption className="flex items-center justify-between gap-3 px-2 py-3">
                    <span className="truncate text-xs text-zinc-400">{mode.name} #{i + 1}</span>
                    <a href={src} download={`image-generator-${i + 1}.png`} className={btnCls}>
                      Download
                    </a>
                  </figcaption>
                </figure>
              ))}
            </div>
            {image && (
              <div className="mt-8 rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-4 shadow-xl shadow-black/25 sm:p-5">
                <h3 className="mb-3 text-sm font-semibold text-zinc-200">
                  Before &amp; After Comparison
                </h3>
                <div className="relative overflow-hidden rounded-[20px] ring-1 ring-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={results[0]} alt="Sesudah" className="w-full" />
                  <div className="absolute inset-0 overflow-hidden border-r-2 border-white/80" style={{ width: `${compare}%` }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image} alt="Sebelum" className="h-full w-full object-cover" />
                  </div>
                  <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-semibold backdrop-blur">Sebelum</span>
                  <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-semibold backdrop-blur">Sesudah</span>
                </div>
                <input aria-label="Geser perbandingan sebelum dan sesudah" type="range" min={0} max={100} value={compare} onChange={(e) => setCompare(Number(e.target.value))} className="mt-4 w-full accent-violet-400" />
              </div>
            )}
          </section>
        )}

        {history.length > 0 && (
          <section className="mt-10">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">Di perangkat ini</p>
            <h2 className="mb-4 mt-1 text-xl font-bold tracking-tight">
              Generation History &amp; Favorite Gallery
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {history.map((item, i) => (
                <figure key={`${item.at}-${i}`} className="overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.035] p-2 shadow-lg shadow-black/20 backdrop-blur transition hover:-translate-y-0.5 hover:border-white/[0.16] motion-reduce:transform-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.src} alt={item.prompt || item.mode} className="aspect-square w-full rounded-[16px] object-cover" />
                  <figcaption className="truncate px-1.5 pt-2.5 text-[11px] font-medium text-zinc-400">{item.mode}</figcaption>
                  <div className="flex items-center justify-between gap-2 px-1.5 pb-1.5 pt-2">
                    <button type="button" aria-pressed={item.favorite} onClick={() => toggleFavorite(i)} className="min-h-9 rounded-full px-2 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-300/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/20">
                      {item.favorite ? "★ Favorit" : "☆ Favorit"}
                    </button>
                    <a href={item.src} download="image-generator.png" className="inline-flex min-h-9 items-center rounded-full px-2 text-[11px] font-semibold text-violet-200 transition hover:bg-violet-400/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-400/20">
                      Unduh
                    </a>
                  </div>
                </figure>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

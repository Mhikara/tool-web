"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { formatId, parseIdNumber } from "@/lib/kalkulator";
import {
  convertZoneTime,
  engagementRate,
  fitWithin,
  followerProgress,
  orderText,
  waLink,
  type ZoneId,
} from "@/lib/alatProduksi";

const inputCls =
  "w-full rounded-xl bg-zinc-900 px-3 py-2.5 text-sm ring-1 ring-white/10 outline-none focus:ring-violet-500/40";
const labelCls = "mb-1 block text-xs text-zinc-500";
const cardCls = "mt-6 rounded-2xl bg-zinc-900/40 p-4 ring-1 ring-white/5";
const btnCls =
  "rounded-xl bg-violet-500/15 px-3 py-2 text-xs font-semibold text-violet-200 ring-1 ring-violet-500/30 hover:bg-violet-500/25";

const num = (raw: string) => parseIdNumber(raw) ?? 0;

export default function AlatTokoKontenPage() {
  const [copied, setCopied] = useState("");
  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
    } catch {
      setCopied("");
    }
  };

  // Pesanan WhatsApp + struk
  const [store, setStore] = useState("Memet Store");
  const [buyer, setBuyer] = useState("");
  const [product, setProduct] = useState("");
  const [qty, setQty] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [waNumber, setWaNumber] = useState("");
  const receipt = useMemo(
    () =>
      orderText({
        storeName: store,
        buyerName: buyer,
        product,
        quantity: num(qty),
        unitPrice: num(unitPrice),
      }),
    [store, buyer, product, qty, unitPrice],
  );
  const orderLink = receipt ? waLink(waNumber, receipt) : null;

  // Engagement & target pengikut
  const [likes, setLikes] = useState("");
  const [comments, setComments] = useState("");
  const [shares, setShares] = useState("");
  const [saves, setSaves] = useState("");
  const [base, setBase] = useState("");
  const engagement = engagementRate(num(likes), num(comments), num(shares), num(saves), num(base));
  const [followers, setFollowers] = useState("");
  const [target, setTarget] = useState("500");
  const progress = followerProgress(num(followers), num(target));

  // Zona waktu
  const [clock, setClock] = useState("19:00");
  const [fromZone, setFromZone] = useState<ZoneId>("WITA");
  const zones: ZoneId[] = ["WIB", "WITA", "WIT"];

  // Resize / kompres gambar
  const [maxSize, setMaxSize] = useState("1080");
  const [quality, setQuality] = useState("0,85");
  const [imgInfo, setImgInfo] = useState("");
  const [imgUrl, setImgUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const processImage = async (file: File) => {
    const bitmap = await createImageBitmap(file);
    const max = Math.max(16, Math.floor(num(maxSize)) || 1080);
    const size = fitWithin(bitmap.width, bitmap.height, max, max);
    if (!size) return;
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    const q = Math.min(1, Math.max(0.1, num(quality) || 0.85));
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        if (imgUrl) URL.revokeObjectURL(imgUrl);
        setImgUrl(URL.createObjectURL(blob));
        setImgInfo(
          `${bitmap.width}x${bitmap.height} (${formatId(file.size / 1024, 0)} KB) → ` +
            `${size.width}x${size.height} JPG (${formatId(blob.size / 1024, 0)} KB)`,
        );
      },
      "image/jpeg",
      q,
    );
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-300">← Kembali</Link>
        <h1 className="mt-3 text-xl font-bold">Alat Toko &amp; Konten</h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Pesanan WhatsApp, struk, gambar, engagement, dan zona waktu. Semua diproses
          di perangkat Anda dan tidak disimpan atau dikirim ke mana pun.
        </p>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">🧾 Pesanan WhatsApp &amp; Struk</h2>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Nama toko</label>
              <input value={store} onChange={(e) => setStore(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Nama pembeli</label>
              <input value={buyer} onChange={(e) => setBuyer(e.target.value)} className={inputCls} /></div>
            <div className="col-span-2"><label className={labelCls}>Produk</label>
              <input value={product} onChange={(e) => setProduct(e.target.value)} placeholder="mis. Gift Card 50rb" className={inputCls} /></div>
            <div><label className={labelCls}>Jumlah</label>
              <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="numeric" className={inputCls} /></div>
            <div><label className={labelCls}>Harga satuan (Rp)</label>
              <input value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} inputMode="decimal" className={inputCls} /></div>
            <div className="col-span-2"><label className={labelCls}>Nomor WhatsApp tujuan (08…)</label>
              <input value={waNumber} onChange={(e) => setWaNumber(e.target.value)} inputMode="tel" placeholder="081234567890" className={inputCls} /></div>
          </div>
          {receipt ? (
            <>
              <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-zinc-900 p-3 text-sm leading-relaxed">{receipt}</pre>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={btnCls} onClick={() => copy(receipt, "struk")}>
                  {copied === "struk" ? "Tersalin ✓" : "Salin struk"}
                </button>
                {orderLink ? (
                  <a href={orderLink} target="_blank" rel="noreferrer" className={btnCls}>
                    Kirim via WhatsApp
                  </a>
                ) : (
                  <span className="px-1 py-2 text-xs text-zinc-600">Isi nomor WA valid untuk tombol kirim</span>
                )}
              </div>
            </>
          ) : (
            <p className="mt-3 text-xs text-zinc-600">Isi produk, jumlah, dan harga untuk membuat struk.</p>
          )}
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">🖼️ Perkecil &amp; Kompres Gambar</h2>
          <p className="mb-3 text-xs text-zinc-500">
            Untuk thumbnail, poster, dan panel komik agar ringan diunggah. Gambar tidak
            meninggalkan perangkat.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Sisi terpanjang maks (px)</label>
              <input value={maxSize} onChange={(e) => setMaxSize(e.target.value)} inputMode="numeric" className={inputCls} /></div>
            <div><label className={labelCls}>Kualitas JPG (0,1–1)</label>
              <input value={quality} onChange={(e) => setQuality(e.target.value)} inputMode="decimal" className={inputCls} /></div>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processImage(file);
            }}
          />
          <button type="button" className={`${btnCls} mt-3`} onClick={() => fileRef.current?.click()}>
            Pilih gambar
          </button>
          {imgInfo && <p className="mt-3 text-xs text-zinc-400">{imgInfo}</p>}
          {imgUrl && (
            <div className="mt-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imgUrl} alt="Hasil kompres" className="max-h-64 rounded-xl ring-1 ring-white/10" />
              <a href={imgUrl} download="gambar-kompres.jpg" className={`${btnCls} mt-3 inline-block`}>
                Unduh hasil JPG
              </a>
            </div>
          )}
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">📈 Engagement &amp; Target Pengikut</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {([
              ["Suka", likes, setLikes],
              ["Komentar", comments, setComments],
              ["Share", shares, setShares],
              ["Simpan", saves, setSaves],
              ["Pengikut/views", base, setBase],
            ] as const).map(([label, value, setter]) => (
              <div key={label}><label className={labelCls}>{label}</label>
                <input value={value} onChange={(e) => setter(e.target.value)} inputMode="numeric" className={inputCls} /></div>
            ))}
          </div>
          {engagement && (
            <p className="mt-3 text-sm">
              Engagement <span className="font-bold">{formatId(engagement.ratePercent)}%</span>
              <span className="text-zinc-500"> · {formatId(engagement.totalInteractions, 0)} interaksi</span>
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Pengikut sekarang</label>
              <input value={followers} onChange={(e) => setFollowers(e.target.value)} inputMode="numeric" className={inputCls} /></div>
            <div><label className={labelCls}>Target pengikut</label>
              <input value={target} onChange={(e) => setTarget(e.target.value)} inputMode="numeric" className={inputCls} /></div>
          </div>
          {progress && followers && (
            <p className="mt-3 text-sm">
              {progress.reached
                ? "Target tercapai 🎉"
                : <>Kurang <span className="font-bold">{formatId(progress.remaining, 0)}</span> pengikut lagi</>}
              <span className="text-zinc-500"> · {formatId(progress.percent)}% tercapai</span>
            </p>
          )}
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">🕐 Zona Waktu Indonesia</h2>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>Jam (HH:MM)</label>
              <input value={clock} onChange={(e) => setClock(e.target.value)} inputMode="numeric" className={inputCls} /></div>
            <div><label className={labelCls}>Dari zona</label>
              <select
                value={fromZone}
                onChange={(e) => setFromZone(e.target.value as ZoneId)}
                className="w-full rounded-xl bg-zinc-900 px-3 py-2.5 text-sm ring-1 ring-white/10 outline-none"
              >
                {zones.map((z) => <option key={z} value={z}>{z}</option>)}
              </select></div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            {zones.map((z) => {
              const converted = convertZoneTime(clock, fromZone, z);
              return (
                <span key={z} className="rounded-full bg-zinc-900 px-3 py-1.5 ring-1 ring-white/10">
                  {z} <span className="font-bold">{converted ? converted.time : "—"}</span>
                </span>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-zinc-600">Untuk jadwal unggah: 19:00 WITA = 18:00 WIB = 20:00 WIT.</p>
        </section>
      </main>
    </div>
  );
}

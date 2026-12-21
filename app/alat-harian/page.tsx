"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatId, parseIdNumber } from "@/lib/kalkulator";
import {
  addDays,
  daysBetween,
  generatePassword,
  prorataSalary,
  roundUpTo,
  sellingPrice,
  textStats,
  transformText,
  type TextMode,
} from "@/lib/alatHarian";

const inputCls =
  "w-full rounded-xl bg-zinc-900 px-3 py-2.5 text-sm ring-1 ring-white/10 outline-none focus:ring-violet-500/40";
const labelCls = "mb-1 block text-xs text-zinc-500";
const cardCls = "mt-6 rounded-2xl bg-zinc-900/40 p-4 ring-1 ring-white/5";
const btnCls =
  "rounded-xl bg-violet-500/15 px-3 py-2 text-xs font-semibold text-violet-200 ring-1 ring-violet-500/30 hover:bg-violet-500/25";

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function AlatHarianPage() {
  // Harga jual toko
  const [cost, setCost] = useState("100000");
  const [margin, setMargin] = useState("5");
  const [feePct, setFeePct] = useState("0,7");
  const [fixedFee, setFixedFee] = useState("0");
  const price = useMemo(() => {
    const c = parseIdNumber(cost);
    const m = parseIdNumber(margin);
    const f = parseIdNumber(feePct);
    const x = parseIdNumber(fixedFee);
    return c === null || m === null || f === null || x === null
      ? null
      : sellingPrice(c, m, f, x);
  }, [cost, margin, feePct, fixedFee]);
  const rounded = price ? roundUpTo(price.price, 500) : null;

  // Teks & caption
  const [text, setText] = useState("");
  const [mode, setMode] = useState<TextMode>("judul");
  const stats = useMemo(() => textStats(text), [text]);
  const transformed = useMemo(() => (text ? transformText(text, mode) : ""), [text, mode]);
  const [copied, setCopied] = useState("");
  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
    } catch {
      setCopied("");
    }
  };

  // Password
  const [pwLength, setPwLength] = useState(16);
  const [pwSymbol, setPwSymbol] = useState(true);
  const [password, setPassword] = useState("");
  const makePassword = () =>
    setPassword(generatePassword({ length: pwLength, simbol: pwSymbol }) ?? "");

  // Tanggal
  const [dateA, setDateA] = useState(todayIso);
  const [dateB, setDateB] = useState(todayIso);
  const [plusDays, setPlusDays] = useState("7");
  const diff = daysBetween(dateA, dateB);
  const plusN = parseIdNumber(plusDays);
  const shifted = plusN !== null && Number.isInteger(plusN) ? addDays(dateA, plusN) : null;

  // Gaji prorata
  const [salary, setSalary] = useState("1800000");
  const [startDate, setStartDate] = useState(todayIso);
  const [closingDate, setClosingDate] = useState(todayIso);
  const [divisor, setDivisor] = useState("30");
  const prorata = useMemo(() => {
    const s = parseIdNumber(salary);
    const d = parseIdNumber(divisor);
    return s === null || d === null ? null : prorataSalary(s, startDate, closingDate, d);
  }, [salary, startDate, closingDate, divisor]);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-300">← Kembali</Link>
        <h1 className="mt-3 text-xl font-bold">Alat Harian: Toko, Caption, Password, Gaji &amp; Tanggal</h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Semua diproses di perangkat Anda dan tidak disimpan atau dikirim ke mana pun.
        </p>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">🛒 Harga Jual Toko</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div><label className={labelCls}>Modal (Rp)</label>
              <input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" className={inputCls} /></div>
            <div><label className={labelCls}>Margin (%)</label>
              <input value={margin} onChange={(e) => setMargin(e.target.value)} inputMode="decimal" className={inputCls} /></div>
            <div><label className={labelCls}>Potongan admin/QRIS (%)</label>
              <input value={feePct} onChange={(e) => setFeePct(e.target.value)} inputMode="decimal" className={inputCls} /></div>
            <div><label className={labelCls}>Biaya tetap (Rp)</label>
              <input value={fixedFee} onChange={(e) => setFixedFee(e.target.value)} inputMode="decimal" className={inputCls} /></div>
          </div>
          {price ? (
            <div className="mt-3 text-sm leading-relaxed">
              <p className="text-lg font-bold">Harga jual Rp{formatId(price.price)}</p>
              <p className="text-xs text-zinc-500">
                Dibulatkan ke atas Rp{rounded !== null ? formatId(rounded) : "—"} · potongan Rp{formatId(price.fee)} ·
                diterima Rp{formatId(price.net)} · untung Rp{formatId(price.profit)}
              </p>
            </div>
          ) : <p className="mt-3 text-lg font-bold">—</p>}
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">✍️ Teks &amp; Caption</h2>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4}
            placeholder="Tempel caption / judul di sini…" className={inputCls} />
          <p className="mt-2 text-xs text-zinc-500">
            {formatId(stats.characters, 0)} karakter · {formatId(stats.words, 0)} kata · {formatId(stats.lines, 0)} baris ·
            {" "}{formatId(stats.hashtags, 0)} hashtag · {formatId(stats.mentions, 0)} mention
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select value={mode} onChange={(e) => setMode(e.target.value as TextMode)} className="rounded-xl bg-zinc-900 px-3 py-2 text-xs ring-1 ring-white/10 outline-none">
              <option value="judul">Huruf Judul</option>
              <option value="kalimat">Huruf Kalimat</option>
              <option value="besar">HURUF BESAR</option>
              <option value="kecil">huruf kecil</option>
              <option value="slug">slug-url</option>
            </select>
            <button type="button" className={btnCls} disabled={!transformed} onClick={() => copy(transformed, "teks")}>
              {copied === "teks" ? "Tersalin ✓" : "Salin hasil"}
            </button>
          </div>
          {transformed && <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-black/20 px-3 py-2 text-sm">{transformed}</p>}
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">🔐 Password Kuat</h2>
          <div className="flex flex-wrap items-end gap-3">
            <div><label className={labelCls}>Panjang ({pwLength})</label>
              <input type="range" min={8} max={64} value={pwLength}
                onChange={(e) => setPwLength(Number(e.target.value))} className="w-40" /></div>
            <label className="flex items-center gap-2 pb-2 text-xs text-zinc-400">
              <input type="checkbox" checked={pwSymbol} onChange={(e) => setPwSymbol(e.target.checked)} /> Pakai simbol
            </label>
            <button type="button" className={btnCls} onClick={makePassword}>Buat password</button>
            {password && (
              <button type="button" className={btnCls} onClick={() => copy(password, "pw")}>
                {copied === "pw" ? "Tersalin ✓" : "Salin"}
              </button>
            )}
          </div>
          {password && <p className="mt-3 break-all rounded-xl bg-black/20 px-3 py-2 font-mono text-sm">{password}</p>}
          <p className="mt-2 text-[11px] text-zinc-500">
            Dibuat acak di perangkat ini, tidak disimpan. Simpan di pengelola kata sandi, jangan kirim lewat chat.
          </p>
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">💵 Gaji Prorata</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div><label className={labelCls}>Gaji 1 bulan (Rp)</label>
              <input value={salary} onChange={(e) => setSalary(e.target.value)} inputMode="decimal" className={inputCls} /></div>
            <div><label className={labelCls}>Tanggal masuk</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Tanggal tutup buku</label>
              <input type="date" value={closingDate} onChange={(e) => setClosingDate(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Pembagi hari / bulan</label>
              <input value={divisor} onChange={(e) => setDivisor(e.target.value)} inputMode="numeric" className={inputCls} /></div>
          </div>
          {prorata ? (
            <div className="mt-3 text-sm leading-relaxed">
              <p className="text-lg font-bold">Dapat Rp{formatId(prorata.total)}</p>
              <p className="text-xs text-zinc-500">
                {formatId(prorata.days, 0)} hari kalender × Rp{formatId(prorata.daily)} per hari.
                Tanggal masuk dan tutup buku ikut dihitung.
              </p>
            </div>
          ) : <p className="mt-3 text-lg font-bold">—</p>}
          <p className="mt-2 text-[11px] text-zinc-500">
            Perkiraan saja. Hasil bisa berbeda bila perusahaan hanya menghitung hari kerja
            atau memakai pembagi hari yang lain.
          </p>
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">📅 Hitung Tanggal</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div><label className={labelCls}>Dari tanggal</label>
              <input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Sampai tanggal</label>
              <input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Tambah hari dari tanggal pertama</label>
              <input value={plusDays} onChange={(e) => setPlusDays(e.target.value)} inputMode="numeric" className={inputCls} /></div>
          </div>
          <p className="mt-3 text-sm">
            Selisih: <b>{diff === null ? "—" : `${formatId(diff, 0)} hari`}</b>
            {shifted && <> · hasil tambah: <b>{shifted}</b></>}
          </p>
        </section>
      </main>
    </div>
  );
}

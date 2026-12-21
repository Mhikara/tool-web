"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CURRENCIES,
  TEMP_UNITS,
  UNITS,
  convertCurrency,
  convertUnit,
  formatId,
  frankfurterUrl,
  parseFrankfurterRate,
  parseIdNumber,
  priceAfterDiscount,
  type Currency,
  type UnitCategory,
} from "@/lib/kalkulator";

const inputCls =
  "w-full rounded-xl bg-zinc-900 px-3 py-2.5 text-sm ring-1 ring-white/10 outline-none focus:ring-violet-500/40";
const labelCls = "mb-1 block text-xs text-zinc-500";
const cardCls = "mt-6 rounded-2xl bg-zinc-900/40 p-4 ring-1 ring-white/5";

export default function KalkulatorPage() {
  // Kurs
  const [amount, setAmount] = useState("486,72");
  const [from, setFrom] = useState<Currency>("MYR");
  const [to, setTo] = useState<Currency>("IDR");
  const [fetched, setFetched] = useState<{ pair: string; rate: number | null; note: string } | null>(null);
  const [manualRate, setManualRate] = useState("");

  useEffect(() => {
    if (from === to) return;
    let alive = true;
    const pair = `${from}-${to}`;
    fetch(frankfurterUrl(from, to))
      .then((r) => r.json())
      .then((data) => {
        if (!alive) return;
        const parsed = parseFrankfurterRate(data, to);
        setFetched({
          pair,
          rate: parsed,
          note: parsed
            ? `Kurs publik Frankfurter (ECB): 1 ${from} = ${formatId(parsed, 4)} ${to}. Kurs bank/money changer bisa berbeda.`
            : "Kurs otomatis tidak tersedia. Isi kurs manual di bawah.",
        });
      })
      .catch(() => {
        if (alive) setFetched({ pair, rate: null, note: "Gagal mengambil kurs. Isi kurs manual di bawah." });
      });
    return () => {
      alive = false;
    };
  }, [from, to]);

  const current = fetched?.pair === `${from}-${to}` ? fetched : null;
  const rate = from === to ? 1 : current?.rate ?? null;
  const rateNote =
    from === to ? "Mata uang sama, kurs 1." : current?.note ?? "Mengambil kurs…";

  const effectiveRate = parseIdNumber(manualRate) ?? rate;
  const currencyResult = useMemo(() => {
    const a = parseIdNumber(amount);
    return a === null || effectiveRate === null
      ? null
      : convertCurrency(a, effectiveRate);
  }, [amount, effectiveRate]);

  // Satuan
  const [category, setCategory] = useState<UnitCategory>("panjang");
  const unitNames = category === "suhu" ? [...TEMP_UNITS] : Object.keys(UNITS[category]);
  const [unitValue, setUnitValue] = useState("1");
  const [unitFrom, setUnitFrom] = useState("km");
  const [unitTo, setUnitTo] = useState("m");
  const unitResult = useMemo(() => {
    const v = parseIdNumber(unitValue);
    return v === null ? null : convertUnit(v, category, unitFrom, unitTo);
  }, [unitValue, category, unitFrom, unitTo]);

  const changeCategory = (c: UnitCategory) => {
    setCategory(c);
    const names = c === "suhu" ? [...TEMP_UNITS] : Object.keys(UNITS[c]);
    setUnitFrom(names[0]);
    setUnitTo(names[1] ?? names[0]);
  };

  // Diskon
  const [price, setPrice] = useState("100000");
  const [percent, setPercent] = useState("25");
  const discountResult = useMemo(() => {
    const p = parseIdNumber(price);
    const d = parseIdNumber(percent);
    return p === null || d === null ? null : priceAfterDiscount(p, d);
  }, [price, percent]);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-300">← Kembali</Link>
        <h1 className="mt-3 text-xl font-bold">Kalkulator Kurs, Satuan &amp; Diskon</h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Hitung di perangkat Anda, hasil tidak disimpan. Kurs otomatis dari API publik
          Frankfurter (data ECB) tanpa akun; bila tidak tersedia, isi kurs manual.
        </p>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">💱 Kurs Mata Uang</h2>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-3 sm:col-span-1">
              <label className={labelCls}>Jumlah</label>
              <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Dari</label>
              <select value={from} onChange={(e) => setFrom(e.target.value as Currency)} className={inputCls}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Ke</label>
              <select value={to} onChange={(e) => setTo(e.target.value as Currency)} className={inputCls}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <p className="mt-3 text-lg font-bold">
            {currencyResult === null ? "—" : `${formatId(currencyResult)} ${to}`}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">{rateNote}</p>
          <label className={`${labelCls} mt-3`}>Kurs manual (opsional, menimpa kurs otomatis)</label>
          <input
            value={manualRate}
            onChange={(e) => setManualRate(e.target.value)}
            inputMode="decimal"
            placeholder={`contoh: 1 ${from} = 4.397,87 ${to}`}
            className={inputCls}
          />
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">📏 Konversi Satuan</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div>
              <label className={labelCls}>Jenis</label>
              <select value={category} onChange={(e) => changeCategory(e.target.value as UnitCategory)} className={inputCls}>
                <option value="panjang">Panjang</option>
                <option value="berat">Berat</option>
                <option value="suhu">Suhu</option>
                <option value="data">Data</option>
                <option value="waktu">Waktu</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Nilai</label>
              <input value={unitValue} onChange={(e) => setUnitValue(e.target.value)} inputMode="decimal" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Dari</label>
              <select value={unitFrom} onChange={(e) => setUnitFrom(e.target.value)} className={inputCls}>
                {unitNames.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Ke</label>
              <select value={unitTo} onChange={(e) => setUnitTo(e.target.value)} className={inputCls}>
                {unitNames.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <p className="mt-3 text-lg font-bold">
            {unitResult === null ? "—" : `${formatId(unitResult, 6)} ${unitTo}`}
          </p>
        </section>

        <section className={cardCls}>
          <h2 className="mb-3 text-sm font-semibold">🏷️ Diskon</h2>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Harga awal (Rp)</label>
              <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Diskon (%)</label>
              <input value={percent} onChange={(e) => setPercent(e.target.value)} inputMode="decimal" className={inputCls} />
            </div>
          </div>
          <p className="mt-3 text-lg font-bold">
            {discountResult === null ? "—" : `Rp${formatId(discountResult)}`}
          </p>
        </section>
      </main>
    </div>
  );
}

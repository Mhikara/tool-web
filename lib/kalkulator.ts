// Kalkulator Kurs, Satuan & Diskon — logika murni, proses di perangkat.
// Kurs diambil dari API publik Frankfurter (tanpa API key) di sisi klien;
// bila gagal, pengguna bisa mengisi kurs manual. Tidak ada data yang disimpan.

export const CURRENCIES = [
  "IDR", "MYR", "USD", "SGD", "THB", "PHP",
  "CNY", "JPY", "KRW", "EUR", "GBP", "AUD",
] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Konversi mata uang memakai kurs: 1 unit `from` = `rate` unit `to`. */
export function convertCurrency(amount: number, rate: number): number | null {
  if (!Number.isFinite(amount) || !Number.isFinite(rate) || rate <= 0) return null;
  return amount * rate;
}

/** URL kurs publik Frankfurter (ECB), tanpa API key. */
export function frankfurterUrl(from: Currency, to: Currency): string {
  return `https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`;
}

/** Ambil kurs dari respons Frankfurter; null bila bentuknya tidak sesuai. */
export function parseFrankfurterRate(data: unknown, to: Currency): number | null {
  if (typeof data !== "object" || data === null) return null;
  const rates = (data as { rates?: unknown }).rates;
  if (typeof rates !== "object" || rates === null) return null;
  const rate = (rates as Record<string, unknown>)[to];
  return typeof rate === "number" && Number.isFinite(rate) && rate > 0 ? rate : null;
}

export type UnitCategory = "panjang" | "berat" | "suhu" | "data" | "waktu";

// Faktor ke satuan dasar: meter, gram, byte, detik. Suhu ditangani khusus.
export const UNITS: Record<Exclude<UnitCategory, "suhu">, Record<string, number>> = {
  panjang: { mm: 0.001, cm: 0.01, m: 1, km: 1000, inci: 0.0254, kaki: 0.3048, mil: 1609.344 },
  berat: { mg: 0.001, g: 1, kg: 1000, ons: 100, kuintal: 100000, ton: 1000000, pon: 453.59237 },
  data: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
  waktu: { detik: 1, menit: 60, jam: 3600, hari: 86400, minggu: 604800 },
};

export const TEMP_UNITS = ["C", "F", "K"] as const;

export function convertUnit(
  value: number,
  category: UnitCategory,
  from: string,
  to: string,
): number | null {
  if (!Number.isFinite(value)) return null;
  if (category === "suhu") {
    if (!TEMP_UNITS.includes(from as (typeof TEMP_UNITS)[number])) return null;
    if (!TEMP_UNITS.includes(to as (typeof TEMP_UNITS)[number])) return null;
    const celsius = from === "C" ? value : from === "F" ? ((value - 32) * 5) / 9 : value - 273.15;
    return to === "C" ? celsius : to === "F" ? (celsius * 9) / 5 + 32 : celsius + 273.15;
  }
  const table = UNITS[category];
  const f = table[from];
  const t = table[to];
  if (!f || !t) return null;
  return (value * f) / t;
}

/** Harga setelah diskon persen (0–100). */
export function priceAfterDiscount(price: number, percent: number): number | null {
  if (!Number.isFinite(price) || !Number.isFinite(percent)) return null;
  if (price < 0 || percent < 0 || percent > 100) return null;
  return price * (1 - percent / 100);
}

/** Format angka Indonesia: pemisah ribuan titik, desimal koma. */
export function formatId(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return "-";
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

/** Parse input pengguna: terima "486,72", "486.72", "1.000.000", "Rp2.140.533". */
export function parseIdNumber(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.,-]/g, "").trim();
  if (!cleaned) return null;
  let normalized: string;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    // Format Indonesia: titik ribuan, koma desimal.
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (cleaned.includes(",")) {
    normalized = cleaned.replace(",", ".");
  } else if ((cleaned.match(/\./g) ?? []).length > 1) {
    normalized = cleaned.replace(/\./g, "");
  } else {
    normalized = cleaned;
  }
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

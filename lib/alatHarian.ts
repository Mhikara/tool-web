// Alat Harian — logika murni, proses di perangkat, tidak ada data disimpan.
// Kebutuhan: harga jual toko, teks/caption, password kuat, hitung tanggal, gaji prorata.

export type SellingPrice = {
  price: number; // harga jual ke pembeli
  fee: number; // potongan persen + biaya tetap
  net: number; // diterima penjual setelah potongan
  profit: number; // net - modal
};

/**
 * Harga jual agar setelah potongan persen (mis. biaya admin/QRIS/marketplace)
 * dan biaya tetap, penjual menerima modal + margin.
 * price = (modal*(1+margin%) + biayaTetap) / (1 - potongan%)
 */
export function sellingPrice(
  cost: number,
  marginPercent: number,
  feePercent: number,
  fixedFee = 0,
): SellingPrice | null {
  if (![cost, marginPercent, feePercent, fixedFee].every(Number.isFinite)) return null;
  if (cost < 0 || marginPercent < 0 || feePercent < 0 || feePercent >= 100 || fixedFee < 0) return null;
  const targetNet = cost * (1 + marginPercent / 100);
  const price = (targetNet + fixedFee) / (1 - feePercent / 100);
  const fee = price - targetNet;
  return { price, fee, net: targetNet, profit: targetNet - cost };
}

/** Bulatkan harga ke atas ke kelipatan terdekat (mis. 500/1000) untuk label toko. */
export function roundUpTo(value: number, step: number): number | null {
  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0) return null;
  return Math.ceil(value / step) * step;
}

export type TextStats = {
  characters: number;
  charactersNoSpaces: number;
  words: number;
  lines: number;
  hashtags: number;
  mentions: number;
};

export function textStats(text: string): TextStats {
  const trimmed = text.trim();
  return {
    characters: text.length,
    charactersNoSpaces: text.replace(/\s/g, "").length,
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    lines: text ? text.split("\n").length : 0,
    hashtags: (text.match(/#[\p{L}\p{N}_]+/gu) ?? []).length,
    mentions: (text.match(/@[\p{L}\p{N}_.]+/gu) ?? []).length,
  };
}

export type TextMode = "besar" | "kecil" | "judul" | "kalimat" | "slug";

export function transformText(text: string, mode: TextMode): string {
  switch (mode) {
    case "besar":
      return text.toLocaleUpperCase("id-ID");
    case "kecil":
      return text.toLocaleLowerCase("id-ID");
    case "judul":
      return text.toLocaleLowerCase("id-ID").replace(/(^|\s)(\S)/g, (_, s, c) => s + c.toLocaleUpperCase("id-ID"));
    case "kalimat":
      return text.toLocaleLowerCase("id-ID").replace(/(^\s*\S|[.!?]\s+\S)/g, (m) => m.toLocaleUpperCase("id-ID"));
    case "slug":
      return text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("id-ID")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
  }
}

const PW_SETS = {
  kecil: "abcdefghjkmnpqrstuvwxyz",
  besar: "ABCDEFGHJKMNPQRSTUVWXYZ",
  angka: "23456789",
  simbol: "!@#$%^&*()-_=+",
} as const;

export type PasswordOptions = { length: number; simbol: boolean };

/**
 * Password acak dari crypto perangkat. `randomIndex` bisa disuntik untuk test;
 * bawaan memakai crypto.getRandomValues (tanpa modulo bias sederhana via rejection).
 */
export function generatePassword(
  options: PasswordOptions,
  randomIndex?: (max: number) => number,
): string | null {
  const { length, simbol } = options;
  if (!Number.isInteger(length) || length < 8 || length > 64) return null;
  const sets = [PW_SETS.kecil, PW_SETS.besar, PW_SETS.angka, ...(simbol ? [PW_SETS.simbol] : [])];
  const all = sets.join("");
  const pick =
    randomIndex ??
    ((max: number) => {
      const limit = Math.floor(256 / max) * max;
      const buf = new Uint8Array(1);
      let v = limit;
      while (v >= limit) {
        crypto.getRandomValues(buf);
        v = buf[0];
      }
      return v % max;
    });
  // Pastikan tiap kelompok terwakili, sisanya acak, lalu acak urutan (Fisher-Yates).
  const chars = sets.map((s) => s[pick(s.length)]);
  while (chars.length < length) chars.push(all[pick(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function parseIsoDate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null;
}

/** Selisih hari kalender dari a ke b (positif bila b sesudah a). */
export function daysBetween(aIso: string, bIso: string): number | null {
  const a = parseIsoDate(aIso);
  const b = parseIsoDate(bIso);
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** Tanggal ISO setelah ditambah n hari (n boleh negatif). */
export function addDays(iso: string, n: number): string | null {
  const d = parseIsoDate(iso);
  if (!d || !Number.isInteger(n)) return null;
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export type ProrataSalary = {
  days: number; // hari kalender terhitung, tanggal masuk dan tutup buku ikut
  daily: number; // gaji bulanan / pembagi hari
  total: number; // daily * days
};

/**
 * Gaji prorata dari tanggal masuk sampai tutup buku.
 * Pembagi bawaan 30 hari; perusahaan bisa memakai pembagi lain
 * (mis. jumlah hari kerja), jadi pembagi bisa diubah pengguna.
 */
export function prorataSalary(
  monthly: number,
  startIso: string,
  closingIso: string,
  divisorDays = 30,
): ProrataSalary | null {
  if (!Number.isFinite(monthly) || monthly < 0) return null;
  if (!Number.isInteger(divisorDays) || divisorDays < 1 || divisorDays > 31) return null;
  const diff = daysBetween(startIso, closingIso);
  if (diff === null || diff < 0) return null;
  const days = diff + 1;
  const daily = monthly / divisorDays;
  return { days, daily, total: daily * days };
}

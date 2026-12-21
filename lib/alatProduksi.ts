// Alat Toko & Konten — logika murni, proses di perangkat, tidak ada data disimpan.
// Kebutuhan sekarang: checkout WhatsApp toko, struk/terbilang, resize gambar
// thumbnail/poster, engagement & target pengikut, zona waktu Indonesia.

/** Normalisasi nomor WA Indonesia: "0812-3456" -> "628123456". Null bila tidak masuk akal. */
export function normalizeWaNumber(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  if (!digits.startsWith("62")) return null;
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export function waLink(rawNumber: string, message: string): string | null {
  const number = normalizeWaNumber(rawNumber);
  if (!number) return null;
  const text = message.trim();
  return text
    ? `https://wa.me/${number}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${number}`;
}

export type OrderInput = {
  storeName: string;
  buyerName: string;
  product: string;
  quantity: number;
  unitPrice: number;
  note?: string;
};

/** Teks pesanan/struk siap salin atau kirim via WhatsApp. Null bila input tidak valid. */
export function orderText(input: OrderInput): string | null {
  const { storeName, buyerName, product, quantity, unitPrice } = input;
  if (!product.trim()) return null;
  if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isInteger(quantity)) return null;
  if (!Number.isFinite(unitPrice) || unitPrice < 0) return null;
  const total = quantity * unitPrice;
  const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
  const lines = [
    storeName.trim() ? `*${storeName.trim()}*` : "*Pesanan*",
    buyerName.trim() ? `Nama: ${buyerName.trim()}` : null,
    `Produk: ${product.trim()}`,
    `Jumlah: ${quantity} x ${rp(unitPrice)}`,
    `Total: ${rp(total)}`,
    `Terbilang: ${terbilang(total)} rupiah`,
    input.note?.trim() ? `Catatan: ${input.note.trim()}` : null,
  ].filter((l): l is string => l !== null);
  return lines.join("\n");
}

const ONES = [
  "", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan",
  "sembilan", "sepuluh", "sebelas",
];

function underThousand(n: number): string {
  if (n < 12) return ONES[n];
  if (n < 20) return `${ONES[n - 10]} belas`;
  if (n < 100) {
    const rest = n % 10;
    return `${ONES[Math.floor(n / 10)]} puluh${rest ? " " + ONES[rest] : ""}`;
  }
  const rest = n % 100;
  const head = n < 200 ? "seratus" : `${ONES[Math.floor(n / 100)]} ratus`;
  return rest ? `${head} ${underThousand(rest)}` : head;
}

/** Terbilang Bahasa Indonesia untuk nominal struk, 0 s.d. < 1 kuadriliun. */
export function terbilang(value: number): string {
  if (!Number.isFinite(value)) return "";
  const n = Math.floor(Math.abs(value));
  if (n === 0) return "nol";
  const scales: Array<[number, string]> = [
    [1e12, "triliun"],
    [1e9, "miliar"],
    [1e6, "juta"],
    [1e3, "ribu"],
  ];
  let rest = n;
  const parts: string[] = [];
  for (const [scale, name] of scales) {
    const chunk = Math.floor(rest / scale);
    if (chunk > 0) {
      parts.push(
        scale === 1e3 && chunk === 1 ? "seribu" : `${underThousand(chunk)} ${name}`,
      );
      rest -= chunk * scale;
    }
  }
  if (rest > 0) parts.push(underThousand(rest));
  return (value < 0 ? "minus " : "") + parts.join(" ");
}

export type Engagement = {
  totalInteractions: number;
  ratePercent: number; // interaksi / basis (pengikut atau views) x 100
};

/** Engagement rate konten: (suka+komentar+share+simpan) / basis. */
export function engagementRate(
  likes: number,
  comments: number,
  shares: number,
  saves: number,
  base: number,
): Engagement | null {
  const nums = [likes, comments, shares, saves, base];
  if (!nums.every((n) => Number.isFinite(n) && n >= 0) || base <= 0) return null;
  const total = likes + comments + shares + saves;
  return { totalInteractions: total, ratePercent: (total / base) * 100 };
}

export type FollowerProgress = {
  remaining: number;
  percent: number;
  reached: boolean;
};

export function followerProgress(current: number, target: number): FollowerProgress | null {
  if (!Number.isFinite(current) || !Number.isFinite(target)) return null;
  if (current < 0 || target <= 0) return null;
  return {
    remaining: Math.max(0, target - current),
    percent: Math.min(100, (current / target) * 100),
    reached: current >= target,
  };
}

export type ZoneId = "WIB" | "WITA" | "WIT";
export const ZONE_OFFSET: Record<ZoneId, number> = { WIB: 7, WITA: 8, WIT: 9 };

/** Konversi jam "HH:MM" antar zona Indonesia. dayShift: -1/0/+1 hari. */
export function convertZoneTime(
  hhmm: string,
  from: ZoneId,
  to: ZoneId,
): { time: string; dayShift: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour > 23 || minute > 59) return null;
  const total = hour * 60 + minute + (ZONE_OFFSET[to] - ZONE_OFFSET[from]) * 60;
  const dayShift = Math.floor(total / 1440);
  const wrapped = ((total % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, "0");
  const mm = String(wrapped % 60).padStart(2, "0");
  return { time: `${hh}:${mm}`, dayShift };
}

/** Ukuran gambar setelah diperkecil agar muat kotak maks, rasio tetap, tidak diperbesar. */
export function fitWithin(
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } | null {
  if (![width, height, maxWidth, maxHeight].every((n) => Number.isFinite(n) && n > 0)) {
    return null;
  }
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

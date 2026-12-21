import assert from "node:assert/strict";
import test from "node:test";
import {
  convertZoneTime,
  engagementRate,
  fitWithin,
  followerProgress,
  normalizeWaNumber,
  orderText,
  terbilang,
  waLink,
} from "../lib/alatProduksi.ts";

test("nomor WA dinormalisasi dan divalidasi", () => {
  assert.equal(normalizeWaNumber("0812-3456-7890"), "6281234567890");
  assert.equal(normalizeWaNumber("+62 812 3456 7890"), "6281234567890");
  assert.equal(normalizeWaNumber("12345"), null);
  assert.equal(normalizeWaNumber(""), null);
});

test("link WA membawa pesan ter-encode", () => {
  assert.equal(
    waLink("081234567890", "Halo, mau pesan 2"),
    "https://wa.me/6281234567890?text=Halo%2C%20mau%20pesan%202",
  );
  assert.equal(waLink("081234567890", ""), "https://wa.me/6281234567890");
  assert.equal(waLink("bukan nomor", "halo"), null);
});

test("terbilang nominal struk", () => {
  assert.equal(terbilang(0), "nol");
  assert.equal(terbilang(11), "sebelas");
  assert.equal(terbilang(115), "seratus lima belas");
  assert.equal(terbilang(1000), "seribu");
  assert.equal(terbilang(63280), "enam puluh tiga ribu dua ratus delapan puluh");
  assert.equal(terbilang(2140533), "dua juta seratus empat puluh ribu lima ratus tiga puluh tiga");
});

test("teks pesanan menghitung total dan terbilang", () => {
  const text = orderText({
    storeName: "Memet Store",
    buyerName: "Budi",
    product: "Gift Card 50rb",
    quantity: 2,
    unitPrice: 52500,
  });
  assert.ok(text?.includes("Total: Rp105.000"));
  assert.ok(text?.includes("Terbilang: seratus lima ribu rupiah"));
  assert.equal(
    orderText({ storeName: "", buyerName: "", product: "", quantity: 1, unitPrice: 1 }),
    null,
  );
  assert.equal(
    orderText({ storeName: "", buyerName: "", product: "X", quantity: 0, unitPrice: 1 }),
    null,
  );
});

test("engagement rate dan progres pengikut", () => {
  const e = engagementRate(100, 10, 5, 5, 1000);
  assert.equal(e?.totalInteractions, 120);
  assert.equal(e?.ratePercent, 12);
  assert.equal(engagementRate(1, 1, 1, 1, 0), null);
  const p = followerProgress(39, 500);
  assert.equal(p?.remaining, 461);
  assert.equal(p?.reached, false);
  assert.equal(followerProgress(500, 500)?.reached, true);
});

test("konversi zona waktu Indonesia", () => {
  assert.deepEqual(convertZoneTime("19:00", "WITA", "WIB"), { time: "18:00", dayShift: 0 });
  assert.deepEqual(convertZoneTime("19:00", "WITA", "WIT"), { time: "20:00", dayShift: 0 });
  assert.deepEqual(convertZoneTime("00:30", "WIB", "WIT"), { time: "02:30", dayShift: 0 });
  assert.deepEqual(convertZoneTime("23:30", "WIT", "WIB"), { time: "21:30", dayShift: 0 });
  assert.equal(convertZoneTime("25:00", "WIB", "WITA"), null);
});

test("fitWithin menjaga rasio dan tidak memperbesar", () => {
  assert.deepEqual(fitWithin(4000, 3000, 1080, 1080), { width: 1080, height: 810 });
  assert.deepEqual(fitWithin(800, 600, 1080, 1080), { width: 800, height: 600 });
  assert.equal(fitWithin(0, 600, 1080, 1080), null);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  daysBetween,
  generatePassword,
  prorataSalary,
  roundUpTo,
  sellingPrice,
  textStats,
  transformText,
} from "../lib/alatHarian.ts";

test("harga jual: modal+margin 5% setelah potongan 0,7%", () => {
  const r = sellingPrice(100000, 5, 0.7);
  assert.ok(r);
  assert.ok(Math.abs(r.net - 105000) < 0.01);
  assert.ok(Math.abs(r.profit - 5000) < 0.01);
  assert.ok(Math.abs(r.price * (1 - 0.007) - 105000) < 0.01);
});

test("harga jual: biaya tetap dan penolakan input", () => {
  const r = sellingPrice(50000, 10, 0, 1000);
  assert.ok(r && Math.abs(r.price - 56000) < 0.01 && Math.abs(r.fee - 1000) < 0.01);
  assert.equal(sellingPrice(-1, 5, 1), null);
  assert.equal(sellingPrice(1000, 5, 100), null);
  assert.equal(roundUpTo(105740, 1000), 106000);
  assert.equal(roundUpTo(106000, 1000), 106000);
  assert.equal(roundUpTo(100, 0), null);
});

test("teks: statistik caption", () => {
  const s = textStats("Halo dunia #sains #petir @toon.kara\nBaris kedua");
  assert.equal(s.words, 7);
  assert.equal(s.lines, 2);
  assert.equal(s.hashtags, 2);
  assert.equal(s.mentions, 1);
  assert.equal(textStats("").words, 0);
});

test("teks: ubah huruf dan slug", () => {
  assert.equal(transformText("halo dunia", "besar"), "HALO DUNIA");
  assert.equal(transformText("HALO DUNIA", "kecil"), "halo dunia");
  assert.equal(transformText("petir menyambar ke atas", "judul"), "Petir Menyambar Ke Atas");
  assert.equal(transformText("halo. apa kabar?", "kalimat"), "Halo. Apa kabar?");
  assert.equal(transformText("Jaringan Dunia 3D!", "slug"), "jaringan-dunia-3d");
});

test("password: panjang, kelompok terwakili, tanpa karakter rancu", () => {
  let seed = 7;
  const rng = (max: number) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed % max;
  };
  const pw = generatePassword({ length: 16, simbol: true }, rng);
  assert.ok(pw && pw.length === 16);
  assert.match(pw, /[a-z]/);
  assert.match(pw, /[A-Z]/);
  assert.match(pw, /[0-9]/);
  assert.doesNotMatch(pw, /[lIO01]/);
  assert.equal(generatePassword({ length: 4, simbol: false }, rng), null);
  assert.equal(generatePassword({ length: 65, simbol: false }, rng), null);
});

test("tanggal: selisih dan tambah hari", () => {
  assert.equal(daysBetween("2026-12-19", "2026-12-25"), 6);
  assert.equal(daysBetween("2026-12-25", "2026-12-19"), -6);
  assert.equal(daysBetween("2026-02-30", "2026-03-01"), null);
  assert.equal(addDays("2026-12-28", 7), "2027-01-04");
  assert.equal(addDays("2027-01-04", -7), "2026-12-28");
  assert.equal(addDays("bukan-tanggal", 1), null);
});

test("gaji prorata: masuk 22 Des, tutup buku 15 Jan, pembagi 30", () => {
  const r = prorataSalary(1800000, "2026-12-22", "2027-01-15");
  assert.ok(r);
  assert.equal(r.days, 25);
  assert.equal(r.daily, 60000);
  assert.equal(r.total, 1500000);
});

test("gaji prorata: masuk 1 Jan, tutup buku 15 Jan, dan penolakan input", () => {
  const r = prorataSalary(1800000, "2027-01-01", "2027-01-15");
  assert.ok(r);
  assert.equal(r.days, 15);
  assert.equal(r.total, 900000);
  assert.equal(prorataSalary(1800000, "2027-01-15", "2027-01-01"), null);
  assert.equal(prorataSalary(1800000, "2027-01-01", "2027-01-15", 0), null);
  assert.equal(prorataSalary(-1, "2027-01-01", "2027-01-15"), null);
});

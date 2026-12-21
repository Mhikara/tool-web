import { test } from "node:test";
import assert from "node:assert/strict";
import {
  convertCurrency,
  convertUnit,
  formatId,
  frankfurterUrl,
  parseFrankfurterRate,
  parseIdNumber,
  priceAfterDiscount,
} from "../lib/kalkulator.ts";

test("kurs: MYR ke IDR", () => {
  const r = convertCurrency(486.72, 4397.8739);
  assert.ok(r !== null && Math.abs(r - 2140533.18) < 0.01);
});

test("kurs: input tidak valid ditolak", () => {
  assert.equal(convertCurrency(100, 0), null);
  assert.equal(convertCurrency(100, -5), null);
  assert.equal(convertCurrency(Number.NaN, 4000), null);
});

test("frankfurter: url dan parse respons", () => {
  assert.equal(
    frankfurterUrl("MYR", "IDR"),
    "https://api.frankfurter.dev/v1/latest?base=MYR&symbols=IDR",
  );
  assert.equal(parseFrankfurterRate({ rates: { IDR: 4397.87 } }, "IDR"), 4397.87);
  assert.equal(parseFrankfurterRate({ rates: {} }, "IDR"), null);
  assert.equal(parseFrankfurterRate(null, "IDR"), null);
  assert.equal(parseFrankfurterRate({ rates: { IDR: "x" } }, "IDR"), null);
});

test("satuan: panjang, berat, data, waktu", () => {
  assert.equal(convertUnit(1, "panjang", "km", "m"), 1000);
  assert.equal(convertUnit(1, "berat", "kg", "ons"), 10);
  assert.equal(convertUnit(1, "data", "GB", "MB"), 1024);
  assert.equal(convertUnit(2, "waktu", "jam", "menit"), 120);
  assert.equal(convertUnit(1, "panjang", "km", "parsec"), null);
});

test("satuan: suhu", () => {
  assert.equal(convertUnit(100, "suhu", "C", "F"), 212);
  assert.equal(convertUnit(32, "suhu", "F", "C"), 0);
  assert.ok(Math.abs((convertUnit(0, "suhu", "C", "K") ?? 0) - 273.15) < 1e-9);
});

test("diskon", () => {
  assert.equal(priceAfterDiscount(100000, 25), 75000);
  assert.equal(priceAfterDiscount(100000, 0), 100000);
  assert.equal(priceAfterDiscount(100000, 101), null);
  assert.equal(priceAfterDiscount(-1, 10), null);
});

test("parse angka Indonesia", () => {
  assert.equal(parseIdNumber("486,72"), 486.72);
  assert.equal(parseIdNumber("486.72"), 486.72);
  assert.equal(parseIdNumber("1.000.000"), 1000000);
  assert.equal(parseIdNumber("Rp2.140.533"), 2140533);
  assert.equal(parseIdNumber("1.234,56"), 1234.56);
  assert.equal(parseIdNumber(""), null);
  assert.equal(parseIdNumber("abc"), null);
});

test("format angka Indonesia", () => {
  assert.equal(formatId(2140533.18), "2.140.533,18");
  assert.equal(formatId(Number.NaN), "-");
});

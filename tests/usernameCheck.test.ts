import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeUsername,
  statusFromHttp,
  checkUsername,
  USERNAME_PLATFORMS,
} from "../lib/usernameCheck.ts";

test("username valid dinormalisasi", () => {
  assert.equal(normalizeUsername("@Mhikara"), "Mhikara");
  assert.equal(normalizeUsername(" toon.kara "), "toon.kara");
});

test("username berbahaya ditolak", () => {
  for (const bad of ["../etc", "a/b", "x", "a b", ".abc", "a..b", "https://x.com", "", 42, null]) {
    assert.equal(normalizeUsername(bad), null, String(bad));
  }
});

test("status http dipetakan jujur", () => {
  assert.equal(statusFromHttp(200), "found");
  assert.equal(statusFromHttp(404), "not_found");
  assert.equal(statusFromHttp(403), "unknown");
  assert.equal(statusFromHttp(429), "unknown");
  assert.equal(statusFromHttp(302), "unknown");
});

test("platform terbatas dan URL dari daftar tetap", async () => {
  assert.ok(USERNAME_PLATFORMS.length <= 10);
  const seen: string[] = [];
  const fake = (async (url: string) => {
    seen.push(String(url));
    return { status: String(url).includes("github") ? 200 : 404 } as Response;
  }) as typeof fetch;
  const results = await checkUsername("Mhikara", fake);
  assert.equal(results.length, USERNAME_PLATFORMS.length);
  assert.equal(results[0].status, "found");
  assert.ok(seen.every((u) => u.startsWith("https://")));
});

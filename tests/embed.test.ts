import { test } from "node:test";
import assert from "node:assert/strict";
import { parseInstagramUrl, parseSoundCloudUrl, extractSoundCloudPlayerUrl } from "../lib/embed.ts";

test("link Instagram publik sah dibersihkan", () => {
  const r = parseInstagramUrl("https://www.instagram.com/reel/ABC123_-x/?igsh=tracking");
  assert.equal(r?.sourceUrl, "https://www.instagram.com/reel/ABC123_-x/");
  assert.equal(r?.embedUrl, "https://www.instagram.com/reel/ABC123_-x/embed/");
  assert.equal(parseInstagramUrl("https://instagram.com/p/ABC12345/")?.type, "p");
});
test("link Instagram tidak sah ditolak", () => {
  for (const u of [
    "http://www.instagram.com/p/ABC12345/",
    "https://instagram.com.evil.com/p/ABC12345/",
    "https://www.instagram.com/toon.kara/",
    "https://user:pass@www.instagram.com/p/ABC12345/",
    "bukan url",
  ]) assert.equal(parseInstagramUrl(u), null, u);
});
test("link SoundCloud track dan set sah dibersihkan", () => {
  assert.equal(
    parseSoundCloudUrl("https://soundcloud.com/artis-contoh/judul-lagu?si=tracking")?.sourceUrl,
    "https://soundcloud.com/artis-contoh/judul-lagu"
  );
  assert.equal(
    parseSoundCloudUrl("https://m.soundcloud.com/artis/sets/album-satu")?.sourceUrl,
    "https://soundcloud.com/artis/sets/album-satu"
  );
});
test("link SoundCloud tidak sah ditolak", () => {
  for (const u of [
    "http://soundcloud.com/artis/judul",
    "https://soundcloud.com.evil.com/artis/judul",
    "https://soundcloud.com/discover",
    "https://soundcloud.com/artis",
    "https://on.soundcloud.com/abc123",
  ]) assert.equal(parseSoundCloudUrl(u), null, u);
});
test("src player SoundCloud hanya dari host resmi", () => {
  assert.ok(extractSoundCloudPlayerUrl('<iframe src="https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fa%2Fb"></iframe>'));
  assert.equal(extractSoundCloudPlayerUrl('<iframe src="https://evil.com/player/"></iframe>'), null);
  assert.equal(extractSoundCloudPlayerUrl("tidak ada iframe"), null);
});

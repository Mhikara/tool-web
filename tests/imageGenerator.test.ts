import assert from "node:assert/strict";
import test from "node:test";
import {
  CATEGORIES,
  IMAGE_MODES,
  buildPrompt,
  enhancePromptLocal,
  findMode,
  parseImageDataUrl,
  sizeForRatio,
  validateGenerate,
} from "../lib/imageGenerator.ts";

test("50 mode CEO lengkap dalam 7 kategori", () => {
  assert.equal(IMAGE_MODES.length, 50);
  assert.equal(new Set(IMAGE_MODES.map((m) => m.id)).size, 50);
  for (const cat of CATEGORIES) {
    assert.ok(IMAGE_MODES.some((m) => m.category === cat), cat);
  }
  assert.ok(findMode("photo-to-anime")?.needsImage);
  assert.equal(findMode("text-to-image")?.kind, "generate");
});

test("validasi generate: prompt, gambar wajib, count dibatasi", () => {
  assert.ok("error" in validateGenerate({ modeId: "text-to-image", prompt: "", negative: "", style: "", ratio: "1:1", count: 1, seed: "", hasImage: false }));
  assert.ok("error" in validateGenerate({ modeId: "photo-to-anime", prompt: "", negative: "", style: "", ratio: "1:1", count: 1, seed: "", hasImage: false }));
  const ok = validateGenerate({ modeId: "text-to-image", prompt: "kucing", negative: "buram", style: "Anime", ratio: "9:16", count: 99, seed: "", hasImage: false });
  assert.ok(!("error" in ok));
  if (!("error" in ok)) {
    assert.equal(ok.count, 4);
    assert.equal(ok.size, "1024x1536");
    assert.match(ok.prompt, /Avoid: buram/);
  }
});

test("prompt enhancer lokal dan buildPrompt", () => {
  assert.match(enhancePromptLocal("kucing", "Anime"), /gaya anime/);
  const mode = findMode("ai-logo-generator")!;
  assert.match(buildPrompt(mode, "toko durian", "", ""), /logo/);
});

test("ukuran rasio dan validasi data URL gambar", () => {
  assert.equal(sizeForRatio("16:9"), "1536x1024");
  assert.equal(sizeForRatio("1:1"), "1024x1024");
  const png = `data:image/png;base64,${Buffer.from("x").toString("base64")}`;
  assert.ok(!("error" in parseImageDataUrl(png)));
  assert.ok("error" in parseImageDataUrl("data:image/gif;base64,AAAA"));
  assert.ok("error" in parseImageDataUrl("bukan gambar"));
});

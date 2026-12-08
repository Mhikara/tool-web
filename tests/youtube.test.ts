import { test } from "node:test";
import assert from "node:assert/strict";
import { youtubeThumbnails, sanitizeFileName, youtubeInfoText, isYoutubeId } from "../lib/youtube.ts";

test("thumbnail resmi semua ukuran dari i.ytimg.com", () => {
  const thumbs = youtubeThumbnails("YJ6MBae2ODE");
  assert.deepEqual(thumbs.map((t) => t.key), ["default", "mqdefault", "hqdefault", "sddefault", "maxresdefault"]);
  assert.equal(thumbs[4].url, "https://i.ytimg.com/vi/YJ6MBae2ODE/maxresdefault.jpg");
  assert.equal(thumbs[2].width, 480);
});
test("id tidak sah tidak menghasilkan thumbnail", () => {
  assert.equal(isYoutubeId("pendek"), false);
  assert.deepEqual(youtubeThumbnails("../evil"), []);
  assert.deepEqual(youtubeThumbnails(""), []);
});
test("nama file dari judul dibersihkan", () => {
  assert.equal(sanitizeFileName('GTA 6: Tanpa/Melanggar? "Hukum"'), "GTA 6 Tanpa Melanggar Hukum");
  assert.equal(sanitizeFileName("   "), "youtube-thumbnail");
  assert.ok(sanitizeFileName("a".repeat(200)).length <= 80);
});
test("teks info video untuk disalin", () => {
  assert.equal(
    youtubeInfoText({ title: "Judul", channel: "Channel", id: "YJ6MBae2ODE" }),
    "Judul\nChannel: Channel\nhttps://www.youtube.com/watch?v=YJ6MBae2ODE"
  );
});

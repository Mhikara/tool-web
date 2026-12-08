import test from "node:test";
import assert from "node:assert/strict";
import { availableResolutions, scaledSize, formatBytes, pickMime, outputName } from "../lib/konverter.ts";

test("resolusi tidak melebihi asli", () => {
  assert.deepEqual(availableResolutions(720), [144, 240, 360, 480, 720]);
  assert.deepEqual(availableResolutions(360), [144, 240, 360]);
  assert.deepEqual(availableResolutions(100), [100]);
});
test("scaledSize menjaga rasio dan genap", () => {
  assert.deepEqual(scaledSize(1920, 1080, 720), { width: 1280, height: 720 });
  assert.deepEqual(scaledSize(1080, 1920, 480), { width: 270, height: 480 });
});
test("formatBytes dan pickMime", () => {
  assert.equal(formatBytes(1536), "1.5 KB");
  assert.equal(pickMime(["a", "b"], (m) => m === "b"), "b");
  assert.equal(pickMime(["a"], () => false), "");
});
test("outputName", () => {
  assert.equal(outputName("Agali Hari 1.mp4", "video", 480, "video/webm"), "Agali Hari 1-480p.webm");
  assert.equal(outputName("Agali.mp4", "audio", 0, "audio/mp4"), "Agali-audio.mp4");
});

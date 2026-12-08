import { test } from "node:test";
import assert from "node:assert/strict";
import { validateOutboundUrl, UrlGuardError } from "../lib/urlGuard.ts";

test("URL CDN media yang sah lolos", () => {
  assert.equal(
    validateOutboundUrl("https://scontent.cdninstagram.com/video.mp4").hostname,
    "scontent.cdninstagram.com"
  );
});
test("localhost dan IP privat ditolak", () => {
  for (const u of ["https://localhost/admin", "https://127.0.0.1/", "https://192.168.1.1/", "https://169.254.169.254/latest/meta-data"]) {
    assert.throws(() => validateOutboundUrl(u), UrlGuardError, u);
  }
});
test("skema non-https dan domain di luar allowlist ditolak", () => {
  assert.throws(() => validateOutboundUrl("http://scontent.cdninstagram.com/a.jpg"), UrlGuardError);
  assert.throws(() => validateOutboundUrl("https://example.com/file.mp4"), UrlGuardError);
});
test("kredensial di URL ditolak", () => {
  assert.throws(() => validateOutboundUrl("https://user:pass@scontent.cdninstagram.com/a.jpg"), UrlGuardError);
});

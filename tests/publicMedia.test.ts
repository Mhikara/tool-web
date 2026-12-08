import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowedPageUrl, mediaFromOpenGraph, parseRedditJson, parseSoundCloudHtml } from "../lib/publicMedia.ts";

test("og:video Facebook/Pinterest terbaca dan entitas ter-decode", () => {
  const html = '<meta property="og:title" content="Judul &amp; Tes"><meta property="og:image" content="https://i.pinimg.com/x.jpg"><meta property="og:video:secure_url" content="https://v.pinimg.com/v.mp4?a=1&amp;b=2">';
  const m = mediaFromOpenGraph(html, "x");
  assert.equal(m?.title, "Judul & Tes");
  assert.equal(m?.mediaType, "video");
  assert.equal(m?.mediaUrl, "https://v.pinimg.com/v.mp4?a=1&b=2");
});

test("Reddit fallback_url dan gambar terbaca", () => {
  const v = parseRedditJson([{ data: { children: [{ data: { title: "T", author: "u", media: { reddit_video: { fallback_url: "https://v.redd.it/abc/DASH_720.mp4" } } } }] } }]);
  assert.equal(v?.mediaType, "video");
  const i = parseRedditJson([{ data: { children: [{ data: { title: "T", url: "https://i.redd.it/x.jpg" } }] } }]);
  assert.equal(i?.mediaType, "image");
  assert.equal(parseRedditJson(null), null);
});

test("SoundCloud hanya mengembalikan stream mp3 sndcdn bila ada", () => {
  const html = '<meta property="og:title" content="Lagu"> https://cf-media.sndcdn.com/progressive/abc.mp3?x=1';
  assert.equal(parseSoundCloudHtml(html)?.mediaType, "audio");
  assert.equal(parseSoundCloudHtml('<meta property="og:title" content="Lagu">'), null);
});

test("URL halaman dibatasi host platform dan https", () => {
  assert.ok(isAllowedPageUrl("https://www.facebook.com/watch?v=1", ["facebook.com"]));
  assert.equal(isAllowedPageUrl("https://facebook.com.evil.example/x", ["facebook.com"]), null);
  assert.equal(isAllowedPageUrl("http://www.facebook.com/x", ["facebook.com"]), null);
});

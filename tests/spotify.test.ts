import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseSpotifyEmbedHtml,
  parseSpotifyOEmbed,
  parseSpotifyTrackId,
} from "../lib/spotify.ts";

const ID = "4uLU6hMCjMI75M1A2tKUQC";

test("link track Spotify terbaca: biasa, intl, embed, dan URI", () => {
  assert.equal(parseSpotifyTrackId(`https://open.spotify.com/track/${ID}?si=abc`), ID);
  assert.equal(parseSpotifyTrackId(`https://open.spotify.com/intl-id/track/${ID}`), ID);
  assert.equal(parseSpotifyTrackId(`https://open.spotify.com/embed/track/${ID}`), ID);
  assert.equal(parseSpotifyTrackId(`spotify:track:${ID}`), ID);
});

test("link bukan track Spotify ditolak", () => {
  assert.equal(parseSpotifyTrackId("https://open.spotify.com/album/" + ID), null);
  assert.equal(parseSpotifyTrackId("https://evil.example/track/" + ID), null);
  assert.equal(parseSpotifyTrackId("http://open.spotify.com/track/" + ID), null);
  assert.equal(parseSpotifyTrackId("judul lagu saja"), null);
  assert.equal(parseSpotifyTrackId(null), null);
});

test("halaman embed: judul, artis, sampul, dan preview terbaca", () => {
  const entity = {
    name: "Lagu Tes",
    artists: [{ name: "Artis Satu" }, { name: "Artis Dua" }],
    duration: 213000,
    audioPreview: { url: "https://p.scdn.co/mp3-preview/abc123" },
    coverArt: { sources: [{ url: "https://i.scdn.co/image/cover123" }] },
  };
  const html =
    '<script id="__NEXT_DATA__" type="application/json">' +
    JSON.stringify({ props: { pageProps: { state: { data: { entity } } } } }) +
    "</script>";
  const track = parseSpotifyEmbedHtml(html, ID);
  assert.equal(track?.name, "Lagu Tes");
  assert.equal(track?.artist, "Artis Satu, Artis Dua");
  assert.equal(track?.cover, "https://i.scdn.co/image/cover123");
  assert.equal(track?.previewUrl, "https://p.scdn.co/mp3-preview/abc123");
  assert.equal(track?.duration, 213000);
});

test("preview di luar CDN Spotify tidak diterima", () => {
  const entity = {
    name: "Lagu Tes",
    artists: [{ name: "Artis" }],
    audioPreview: { url: "https://evil.example/mp3-preview/abc" },
  };
  const html =
    '<script id="__NEXT_DATA__">' +
    JSON.stringify({ props: { pageProps: { state: { data: { entity } } } } }) +
    "</script>";
  assert.equal(parseSpotifyEmbedHtml(html, ID)?.previewUrl, null);
});

test("fallback og dan oEmbed terbaca", () => {
  const html =
    '<meta property="og:title" content="Judul &amp; Tes">' +
    '<meta property="og:image" content="https://i.scdn.co/image/x">' +
    '"https://p.scdn.co/mp3-preview/xyz"';
  const track = parseSpotifyEmbedHtml(html, ID);
  assert.equal(track?.name, "Judul & Tes");
  assert.equal(track?.previewUrl, "https://p.scdn.co/mp3-preview/xyz");
  assert.equal(parseSpotifyEmbedHtml("<html></html>", ID), null);

  const oembed = parseSpotifyOEmbed(
    { title: "Dari oEmbed", thumbnail_url: "https://i.scdn.co/image/y" },
    ID
  );
  assert.equal(oembed?.name, "Dari oEmbed");
  assert.equal(oembed?.previewUrl, null);
});

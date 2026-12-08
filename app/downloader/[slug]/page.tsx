"use client";
import { useState, use } from "react";
import { getDownloaderBySlug } from "@/lib/downloaderTools";
import { notFound } from "next/navigation";
import { addDownload } from "@/lib/localDownloadDb";
import PlatformIcon from "@/components/PlatformIcon";
import { sanitizeFileName, youtubeInfoText, type YoutubeThumbnail } from "@/lib/youtube";

type MediaResult = { title?: string; cover?: string; author?: { username?: string; name?: string }; duration?: number; downloadVideoHd?: string; videoHd?: string; downloadVideo?: string; videoNormal?: string; videoUrl?: string; downloadAudio?: string; audioUrl?: string; images?: string[]; imageHd?: string; imageUrl?: string; downloadImage?: string; note?: string };
type SpotifyTrack = { id?: string; name?: string; artist?: string; cover?: string | null; spotifyUrl?: string | null; previewUrl?: string | null; album?: string; duration?: number };
type TiktokSearchResult = { title?: string; cover?: string; author?: string; videoUrl?: string | null; audioUrl?: string | null };
type YoutubeInfo = { id?: string; title?: string; channel?: string; duration?: number; thumbnail?: string; embedUrl?: string; sourceUrl?: string; thumbnails?: YoutubeThumbnail[] };
type TwitterResult = { title?: string; username?: string; author?: string; thumbnail?: string | null; mediaUrl?: string };
type GenericResult = { title?: string; author?: string | null; thumbnail?: string | null; mediaUrl?: string; mediaType?: "video" | "image" | "audio" };
type EmbedResult = { title?: string; author?: string | null; thumbnail?: string | null; embedUrl?: string; sourceUrl?: string; note?: string };
function errMessage(e: unknown, fallback: string): string { return e instanceof Error && e.message ? e.message : fallback; }

export default function DownloaderDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const tool = getDownloaderBySlug(slug);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MediaResult | null>(null);
  const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
  const [spotifyNote, setSpotifyNote] = useState("");
  const [tiktokMode, setTiktokMode] = useState<"link" | "search">("link");
  const [tiktokResults, setTiktokResults] = useState<TiktokSearchResult[]>([]);
  const [ytInfo, setYtInfo] = useState<YoutubeInfo | null>(null);
  const [twitterResult, setTwitterResult] = useState<TwitterResult | null>(null);
  const [genericResult, setGenericResult] = useState<GenericResult | null>(null);
  const [embedResult, setEmbedResult] = useState<EmbedResult | null>(null);
  const genericSlugs = ["facebook", "pinterest", "reddit"];
  const isGeneric = genericSlugs.includes(slug);
  if (!tool) return notFound();

  const wrap = { background: "#0B0710", minHeight: "100vh", color: "#F3EEFA", fontFamily: "sans-serif", padding: 24 };
  const inputStyle = {
    width: "100%", padding: 12, marginBottom: 12, borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.1)", background: "#1C1226", color: "#F3EEFA",
  } as const;
  const btnStyle = {
    width: "100%", padding: 12, borderRadius: 10, border: "none",
    background: "#A855F7", color: "#fff", fontWeight: 700,
  } as const;
  const tabBtn = (active: boolean) => ({
    flex: 1, padding: 10, borderRadius: 8, border: "1px solid rgba(255,255,255,0.1)",
    background: active ? "#A855F7" : "transparent", color: active ? "#fff" : "#9C90AC",
    fontWeight: 600, fontSize: 13,
  } as const);

  const handleYoutubeInfo = async () => {
    if (!input.trim()) { setStatus("Tempel URL YouTube dulu."); return; }
    setLoading(true); setStatus("Mengambil info..."); setYtInfo(null);
    try {
      const res = await fetch("/api/downloader/youtube", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input, action: "info" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal");
      setYtInfo(data); setStatus("");
    } catch (e) { setStatus(errMessage(e, "Gagal mengambil info.")); }
    finally { setLoading(false); }
  };


  const downloadThumbnail = async (thumb: YoutubeThumbnail) => {
    if (!ytInfo) return;
    setStatus(`Mengunduh thumbnail ${thumb.label}...`);
    try {
      const res = await fetch(`/api/proxy-gambar?url=${encodeURIComponent(thumb.url)}`);
      if (!res.ok) throw new Error("Ukuran ini tidak tersedia untuk video tersebut.");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${sanitizeFileName(ytInfo.title || "youtube-thumbnail")}-${thumb.key}.jpg`;
      a.click();
      URL.revokeObjectURL(a.href);
      setStatus("Thumbnail terunduh.");
    } catch (e) { setStatus(errMessage(e, "Gagal mengunduh thumbnail.")); }
  };

  const copyYoutubeInfo = async () => {
    if (!ytInfo) return;
    try {
      await navigator.clipboard.writeText(youtubeInfoText(ytInfo));
      setStatus("Info video tersalin.");
    } catch { setStatus("Gagal menyalin info video."); }
  };

  const handleTiktok = async () => {
    if (!input.trim()) { setStatus("Tempel link TikTok dulu."); return; }
    setLoading(true); setStatus("Mengambil data..."); setResult(null);
    try {
      const res = await fetch("/api/downloader/tiktok", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal");
      setResult(data); setStatus("");
      try {
        addDownload({
          platform: "tiktok",
          title: data.title || "TikTok",
          url: input,
          mediaType: data.images?.length ? "image" : "video",
          quality: data.videoHd ? "HD" : "normal",
        });
      } catch {}
    } catch (e) { setStatus(errMessage(e, "Gagal memproses.")); }
    finally { setLoading(false); }
  };

  const handleTiktokSearch = async () => {
    setLoading(true); setStatus("Mencari..."); setTiktokResults([]);
    try {
      const res = await fetch("/api/downloader/tiktok-search", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: input }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal");
      setTiktokResults(data.results || []);
      setStatus((data.results && data.results.length) ? "" : "Tidak ada hasil.");
    } catch (e) { setStatus(errMessage(e, "Gagal mencari.")); }
    finally { setLoading(false); }
  };


  const handleEmbed = async () => {
    if (!input.trim()) { setStatus(`Tempel link ${tool.title} dulu.`); return; }
    setLoading(true); setStatus("Mengambil embed resmi..."); setEmbedResult(null);
    try {
      const res = await fetch(`/api/downloader/${slug}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input.trim(), action: "embed" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengambil embed.");
      setEmbedResult(data); setStatus("");
    } catch (e) { setStatus(errMessage(e, "Gagal memproses link.")); }
    finally { setLoading(false); }
  };

  const handleSpotifySearch = async () => {
    if (!input.trim()) { setStatus("Tempel link track Spotify dulu."); return; }
    setLoading(true); setStatus("Mengambil lagu dari Spotify..."); setTracks([]); setSpotifyNote("");
    try {
      const res = await fetch("/api/downloader/spotify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: input.trim(), action: "info" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal");
      setTracks(data.tracks || []);
      setSpotifyNote(data.note || "");
      setStatus((data.tracks && data.tracks.length) ? "" : "Tidak ada hasil.");
    } catch (e) { setStatus(errMessage(e, "Gagal memproses Spotify.")); }
    finally { setLoading(false); }
  };

  const handleSpotifyDownload = async (track: SpotifyTrack) => {
    if (!track.previewUrl) return;
    setLoading(true); setStatus("Mengunduh preview Spotify...");
    try {
      const res = await fetch("/api/downloader/spotify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "download", mediaUrl: track.previewUrl }),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || "Gagal mengunduh preview."); }
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "spotify-preview-30-detik.mp3";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
      setStatus("Preview berhasil diunduh.");
    } catch (e) { setStatus(errMessage(e, "Gagal mengunduh preview.")); }
    finally { setLoading(false); }
  };

  const handleTwitter = async () => {
    if (!input.trim()) {
      setStatus("Tempel link postingan X/Twitter dulu.");
      return;
    }

    setLoading(true);
    setStatus("Mengambil video dari X/Twitter...");
    setTwitterResult(null);

    try {
      const res = await fetch("/api/downloader/twitter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input.trim(), action: "info" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengambil video.");

      setTwitterResult(data);
      setStatus("");
    } catch (e) {
      setStatus(errMessage(e, "Gagal memproses link X/Twitter."));
    } finally {
      setLoading(false);
    }
  };

  const handleTwitterDownload = async () => {
    if (!twitterResult?.mediaUrl) return;

    setLoading(true);
    setStatus("Mengunduh video X/Twitter...");

    try {
      const res = await fetch("/api/downloader/twitter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "download",
          mediaUrl: twitterResult.mediaUrl,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Gagal mengunduh video.");
      }

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = "x-twitter-video.mp4";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
      setStatus("Video berhasil diunduh.");
    } catch (e) {
      setStatus(errMessage(e, "Gagal mengunduh video."));
    } finally {
      setLoading(false);
    }
  };


  const handleGeneric = async () => {
    if (!input.trim()) { setStatus(`Tempel link ${tool.title} dulu.`); return; }
    setLoading(true); setStatus(`Mengambil media dari ${tool.title}...`); setGenericResult(null);
    try {
      const res = await fetch(`/api/downloader/${slug}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input.trim(), action: "info" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengambil media.");
      setGenericResult(data); setStatus("");
    } catch (e) { setStatus(errMessage(e, `Gagal memproses link ${tool.title}.`)); }
    finally { setLoading(false); }
  };

  const handleGenericDownload = async () => {
    if (!genericResult?.mediaUrl) return;
    setLoading(true); setStatus("Mengunduh...");
    try {
      const res = await fetch(`/api/downloader/${slug}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "download", mediaUrl: genericResult.mediaUrl }),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || "Gagal mengunduh."); }
      const blob = await res.blob();
      const ext = genericResult.mediaType === "audio" ? "mp3" : genericResult.mediaType === "video" ? "mp4" : "jpg";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${slug}-media.${ext}`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(a.href);
      setStatus("Berhasil diunduh.");
    } catch (e) { setStatus(errMessage(e, "Gagal mengunduh.")); }
    finally { setLoading(false); }
  };

  const fmtDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, "0");
    return m + ":" + s;
  };

  return (
    <div style={wrap}>
      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, display: "flex", alignItems: "center", gap: 10 }}><PlatformIcon slug={tool.slug} title={tool.title} size={36} /> {tool.title}</h1>
        <p style={{ color: "#9C90AC", fontSize: 13, marginBottom: 20 }}>{tool.description}</p>

        {slug === "tiktok" && (
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <button type="button" onClick={() => { setTiktokMode("link"); setInput(""); setTiktokResults([]); setResult(null); setStatus(""); }} style={tabBtn(tiktokMode === "link")}>Paste Link</button>
            <button type="button" onClick={() => { setTiktokMode("search"); setInput(""); setResult(null); setStatus(""); }} style={tabBtn(tiktokMode === "search")}>Cari Judul</button>
          </div>
        )}

        <input
          type="text"
          placeholder={
            slug === "spotify" ? "Tempel link track Spotify (open.spotify.com/track/...)" :
            slug === "tiktok" && tiktokMode === "search" ? "Cari video TikTok..." :
            slug === "youtube" ? "Tempel URL YouTube..." :
            "Paste link di sini..."
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={inputStyle}
        />

        {slug === "youtube" && (
          <>
            <button type="button" disabled={loading} onClick={handleYoutubeInfo} style={{ ...btnStyle, background: "linear-gradient(90deg,#ef4444,#f43f5e)", marginBottom: 12 }}>
              {loading ? "Memproses..." : "Ambil Info"}
            </button>
            {ytInfo && (
              <div style={{ marginTop: 8, background: "#1C1226", borderRadius: 14, padding: 16, border: "1px solid rgba(255,255,255,0.08)" }}>
                <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
                  {ytInfo.thumbnail && <img src={ytInfo.thumbnail} alt="" style={{ width: 120, height: 68, borderRadius: 8, objectFit: "cover", flexShrink: 0 }} />}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.35, marginBottom: 4 }}>{ytInfo.title}</div>
                    <div style={{ fontSize: 11, color: "#9C90AC" }}>
                      {ytInfo.channel}{ytInfo.duration ? " · " + fmtDuration(ytInfo.duration) : ""}
                    </div>
                  </div>
                </div>
                <div style={{ width: "100%", aspectRatio: "16 / 9", overflow: "hidden", borderRadius: 10, background: "#000" }}>
                  <iframe
                    src={ytInfo.embedUrl || `https://www.youtube-nocookie.com/embed/${ytInfo.id}`}
                    title={ytInfo.title || "YouTube video"}
                    style={{ width: "100%", height: "100%", border: 0 }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Unduh Thumbnail</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {(ytInfo.thumbnails || []).map((thumb) => (
                      <button key={thumb.key} type="button" onClick={() => downloadThumbnail(thumb)} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.14)", background: "rgba(255,255,255,0.06)", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                        {thumb.label}
                      </button>
                    ))}
                    <button type="button" onClick={copyYoutubeInfo} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.14)", background: "transparent", color: "#E9D5FF", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                      Salin Info Video
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: 11, color: "#9C90AC", lineHeight: 1.6, marginTop: 12 }}>
                  Pemutaran menggunakan YouTube resmi. Download video langsung tidak tersedia di sini. Gunakan fitur download dari pemilik video atau sumber yang Anda punya izin untuk mengunduhnya.
                </p>
              </div>
            )}
          </>
        )}

        {slug === "tiktok" && tiktokMode === "link" && (
          <button type="button" disabled={loading} onClick={handleTiktok} style={btnStyle}>{loading ? "Memproses..." : "Ambil Video"}</button>
        )}
        {slug === "tiktok" && tiktokMode === "search" && (
          <button type="button" disabled={loading} onClick={handleTiktokSearch} style={btnStyle}>{loading ? "Mencari..." : "Cari Video"}</button>
        )}
        {slug === "instagram" && <button type="button" disabled={loading} onClick={handleEmbed} style={btnStyle}>{loading ? "Memproses..." : "Tampilkan Embed Resmi"}</button>}
        {slug === "soundcloud" && <button type="button" disabled={loading} onClick={handleEmbed} style={{ ...btnStyle, background: "#FF5500" }}>{loading ? "Memproses..." : "Tampilkan Pemutar Resmi"}</button>}
        {slug === "spotify" && <button type="button" disabled={loading} onClick={handleSpotifySearch} style={{ ...btnStyle, background: "#1DB954" }}>{loading ? "Memproses..." : "Ambil Lagu"}</button>}
        {slug === "twitter" && <button type="button" disabled={loading} onClick={handleTwitter} style={btnStyle}>{loading ? "Memproses..." : "Ambil Video"}</button>}
        {isGeneric && <button type="button" disabled={loading} onClick={handleGeneric} style={btnStyle}>{loading ? "Memproses..." : "Ambil Media"}</button>}

        {status && <p style={{ marginTop: 12, fontSize: 13, color: "#9C90AC" }}>{status}</p>}

        {slug === "twitter" && twitterResult && (
          <div style={{ marginTop: 20, padding: 16, borderRadius: 14, background: "#1C1226", border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
              {twitterResult.title || "Video X/Twitter"}
            </div>
            <div style={{ fontSize: 12, color: "#C4B5FD", marginBottom: 12 }}>
              @{twitterResult.username || twitterResult.author || "Unknown"}
            </div>
            <video
              controls
              playsInline
              preload="metadata"
              poster={twitterResult.thumbnail || undefined}
              src={twitterResult.mediaUrl}
              style={{ width: "100%", maxHeight: 420, borderRadius: 10, background: "#000" }}
            />
            <button
              type="button"
              disabled={loading}
              onClick={handleTwitterDownload}
              style={{ ...btnStyle, marginTop: 14, background: "linear-gradient(90deg,#374151,#111827)" }}
            >
              {loading ? "Mengunduh..." : "Download Video MP4"}
            </button>
          </div>
        )}





        {isGeneric && genericResult && (
          <div style={{ marginTop: 20, padding: 16, borderRadius: 14, background: "#1C1226", border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>{genericResult.title || tool.title}</div>
            {genericResult.author && <div style={{ fontSize: 12, color: "#C4B5FD", marginBottom: 12 }}>{genericResult.author}</div>}
            {genericResult.mediaType === "video" && (
              <video controls playsInline preload="metadata" poster={genericResult.thumbnail || undefined} src={genericResult.mediaUrl} style={{ width: "100%", maxHeight: 420, borderRadius: 10, background: "#000" }} />
            )}
            {genericResult.mediaType === "image" && (
              <img src={genericResult.mediaUrl} alt="" style={{ width: "100%", borderRadius: 10 }} />
            )}
            {genericResult.mediaType === "audio" && (
              <audio controls preload="metadata" src={genericResult.mediaUrl} style={{ width: "100%" }} />
            )}
            <button type="button" disabled={loading} onClick={handleGenericDownload} style={{ ...btnStyle, marginTop: 14 }}>
              {loading ? "Mengunduh..." : "Download"}
            </button>
          </div>
        )}

        {slug === "spotify" && (
          <p style={{ marginTop: 12, fontSize: 12, color: "#9C90AC", lineHeight: 1.6 }}>
            Tempel link track Spotify untuk mendengar dan mengunduh preview resmi 30 detik dari Spotify, bukan lagu penuh. Pencarian judul hanya aktif bila API Spotify dikonfigurasi.
          </p>
        )}
        {spotifyNote && (
          <div style={{ marginTop: 16, padding: 16, background: "rgba(29,185,84,0.1)", border: "1px solid rgba(29,185,84,0.3)", borderRadius: 12, fontSize: 13, color: "#A7F3C5" }}>
            {spotifyNote}
          </div>
        )}

        {result && slug === "tiktok" && (
          <div style={{ marginTop: 20, background: "#1C1226", borderRadius: 14, padding: 16, border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
              {result.cover && <img src={result.cover} alt="" style={{ width: 90, height: 120, borderRadius: 10, objectFit: "cover", flexShrink: 0 }} />}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.35, marginBottom: 6 }}>{result.title}</div>
                <div style={{ fontSize: 12, color: "#C4B5FD", marginBottom: 4 }}>@{result.author?.username || result.author?.name || "-"}</div>
                {result.duration != null && <div style={{ fontSize: 11, color: "#9C90AC" }}>Durasi: {result.duration}s</div>}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(result.downloadVideoHd || result.videoHd) && (
                <a href={result.downloadVideoHd || ("/api/downloader/tiktok/file?url=" + encodeURIComponent(result.videoHd || "") + "&filename=tiktok-hd.mp4")}
                  style={{ ...btnStyle, display: "block", textAlign: "center", textDecoration: "none", background: "linear-gradient(90deg,#7C3AED,#A855F7)" }}>
                  Download HD (No Watermark)
                </a>
              )}
              {(result.downloadVideo || result.videoNormal || result.videoUrl) && (
                <a href={result.downloadVideo || ("/api/downloader/tiktok/file?url=" + encodeURIComponent(result.videoNormal || result.videoUrl || "") + "&filename=tiktok-nowm.mp4")}
                  style={{ ...btnStyle, display: "block", textAlign: "center", textDecoration: "none", background: "#374151" }}>
                  Download Biasa (No Watermark)
                </a>
              )}
              {(result.downloadAudio || result.audioUrl) && (
                <a href={result.downloadAudio || ("/api/downloader/tiktok/file?url=" + encodeURIComponent(result.audioUrl || "") + "&filename=tiktok-audio.mp3")}
                  style={{ ...btnStyle, display: "block", textAlign: "center", textDecoration: "none", background: "#EC4899" }}>
                  Download Audio (MP3)
                </a>
              )}
            </div>
            {result.images && result.images.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#A78BFA", marginBottom: 8 }}>FOTO ({result.images.length})</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {result.images.map((img: string, i: number) => (
                    <div key={i} style={{ minWidth: 0 }}>
                      <img src={img} alt={"Foto TikTok " + (i + 1)} style={{ width: "100%", borderRadius: 8, aspectRatio: "1", objectFit: "cover", display: "block" }} />
                      <a
                        href={"/api/downloader/tiktok/file?url=" + encodeURIComponent(img) + "&filename=tiktok-foto-" + (i + 1) + ".jpg"}
                        download={"tiktok-foto-" + (i + 1) + ".jpg"}
                        style={{ ...btnStyle, display: "block", textAlign: "center", textDecoration: "none", marginTop: 6, padding: "10px 6px", fontSize: 12, background: "linear-gradient(90deg,#7C3AED,#A855F7)" }}
                      >
                        Download Foto {i + 1}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {(slug === "instagram" || slug === "soundcloud") && embedResult && (
          <div style={{ marginTop: 20, background: "#1C1226", borderRadius: 14, padding: 16, border: "1px solid rgba(255,255,255,0.08)" }}>
            {embedResult.title && <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{embedResult.title}</div>}
            {embedResult.author && <div style={{ fontSize: 12, color: "#C4B5FD", marginBottom: 12 }}>{embedResult.author}</div>}
            {embedResult.embedUrl && (
              <iframe
                src={embedResult.embedUrl}
                title={embedResult.title || tool.title}
                style={{ width: "100%", height: slug === "instagram" ? 560 : 166, border: 0, borderRadius: 10, background: "#fff" }}
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                loading="lazy"
              />
            )}
            {embedResult.note && <p style={{ fontSize: 11, color: "#9C90AC", lineHeight: 1.6, marginTop: 12 }}>{embedResult.note}</p>}
            {embedResult.sourceUrl && (
              <a href={embedResult.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 8, color: "#A78BFA", fontSize: 12 }}>
                Buka tautan asli
              </a>
            )}
          </div>
        )}

        {tiktokResults.length > 0 && (
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 12 }}>
            {tiktokResults.map((v, i) => (
              <div key={i} style={{ background: "#1C1226", borderRadius: 12, padding: 12 }}>
                <div style={{ display: "flex", gap: 10 }}>
                  {v.cover && <img src={v.cover} alt="" style={{ width: 60, height: 80, borderRadius: 8, objectFit: "cover" }} />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.4 }}>{v.title || "(tanpa judul)"}</div>
                    <div style={{ fontSize: 11, color: "#9C90AC", marginTop: 4 }}>{v.author}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  {v.videoUrl && (
                    <a href={"/api/downloader/tiktok/file?url=" + encodeURIComponent(v.videoUrl) + "&filename=tiktok-" + (i + 1) + ".mp4"}
                      style={{ ...btnStyle, flex: 1, textAlign: "center", textDecoration: "none", padding: 8, fontSize: 12 }}>Video</a>
                  )}
                  {v.audioUrl && (
                    <a href={"/api/downloader/tiktok/file?url=" + encodeURIComponent(v.audioUrl) + "&filename=tiktok-audio-" + (i + 1) + ".mp3"}
                      style={{ ...btnStyle, flex: 1, textAlign: "center", textDecoration: "none", padding: 8, fontSize: 12, background: "#EC4899" }}>Audio</a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tracks.length > 0 && (
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 10 }}>
            {tracks.map((t, i) => (
              <div key={i} style={{ display: "flex", gap: 10, background: "#1C1226", borderRadius: 12, padding: 12, alignItems: "center" }}>
                {t.cover && <img src={t.cover} alt="" style={{ width: 48, height: 48, borderRadius: 8 }} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{t.name}</div>
                  <div style={{ fontSize: 11, color: "#9C90AC" }}>{t.artist}</div>
                  {t.id && (
                    <iframe
                      src={`https://open.spotify.com/embed/track/${encodeURIComponent(t.id)}`}
                      title={`Spotify player: ${t.name}`}
                      width="100%"
                      height="152"
                      style={{ border: 0, borderRadius: 10, marginTop: 8 }}
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                    />
                  )}
                  {t.previewUrl && (
                    <>
                      <audio controls preload="metadata" src={t.previewUrl} style={{ width: "100%", marginTop: 8 }} />
                      <button type="button" disabled={loading} onClick={() => handleSpotifyDownload(t)}
                        style={{ ...btnStyle, marginTop: 8, padding: 10, fontSize: 13, background: "#1DB954" }}>
                        Download Preview MP3 (30 detik)
                      </button>
                    </>
                  )}
                  {t.spotifyUrl && (
                    <a href={t.spotifyUrl} target="_blank" rel="noopener noreferrer"
                      style={{ display: "inline-block", marginTop: 8, color: "#1DB954", fontSize: 12 }}>
                      Buka di Spotify
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

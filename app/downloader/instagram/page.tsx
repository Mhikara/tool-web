"use client";
import { useState } from "react";
import PlatformIcon from "@/components/PlatformIcon";

type EmbedResult = { embedUrl?: string; sourceUrl?: string; note?: string };

export default function InstagramEmbedPage() {
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EmbedResult | null>(null);

  const wrap = { background: "#0B0710", minHeight: "100vh", color: "#F3EEFA", fontFamily: "sans-serif", padding: 24 };
  const inputStyle = {
    width: "100%", padding: 12, marginBottom: 12, borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.1)", background: "#1C1226", color: "#F3EEFA",
  } as const;
  const btnStyle = {
    width: "100%", padding: 12, borderRadius: 10, border: "none",
    background: "#A855F7", color: "#fff", fontWeight: 700,
  } as const;

  const handleEmbed = async () => {
    if (!input.trim()) { setStatus("Tempel link Instagram dulu."); return; }
    setLoading(true); setStatus("Mengambil embed resmi..."); setResult(null);
    try {
      const res = await fetch("/api/downloader/instagram", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input.trim(), action: "embed" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengambil embed.");
      setResult(data); setStatus("");
    } catch (e) {
      setStatus(e instanceof Error && e.message ? e.message : "Gagal memproses link.");
    } finally { setLoading(false); }
  };

  return (
    <div style={wrap}>
      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, display: "flex", alignItems: "center", gap: 10 }}>
          <PlatformIcon slug="instagram" title="Instagram" size={36} /> Instagram
        </h1>
        <p style={{ color: "#9C90AC", fontSize: 13, marginBottom: 20 }}>
          Tampilkan embed resmi postingan/Reels publik
        </p>
        <input
          type="text"
          placeholder="Tempel link postingan/Reels Instagram publik..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={inputStyle}
        />
        <button type="button" disabled={loading} onClick={handleEmbed} style={btnStyle}>
          {loading ? "Memproses..." : "Tampilkan Embed Resmi"}
        </button>
        {status && <p style={{ marginTop: 12, fontSize: 13, color: "#9C90AC" }}>{status}</p>}
        {result && (
          <div style={{ marginTop: 20, background: "#1C1226", borderRadius: 14, padding: 16, border: "1px solid rgba(255,255,255,0.08)" }}>
            {result.embedUrl && (
              <iframe
                src={result.embedUrl}
                title="Instagram embed"
                style={{ width: "100%", height: 560, border: 0, borderRadius: 10, background: "#fff" }}
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                loading="lazy"
              />
            )}
            {result.note && <p style={{ fontSize: 11, color: "#9C90AC", lineHeight: 1.6, marginTop: 12 }}>{result.note}</p>}
            {result.sourceUrl && (
              <a href={result.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 8, color: "#A78BFA", fontSize: 12 }}>
                Buka tautan asli
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

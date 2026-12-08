"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  availableResolutions,
  scaledSize,
  formatBytes,
  pickMime,
  outputName,
  VIDEO_MIMES,
  AUDIO_MIMES,
} from "@/lib/konverter";

type Meta = { width: number; height: number; duration: number };
type Result = { url: string; name: string; size: number; mime: string };

export default function KonverterPage() {
  const [file, setFile] = useState<File | null>(null);
  const [srcUrl, setSrcUrl] = useState("");
  const [meta, setMeta] = useState<Meta | null>(null);
  const [mode, setMode] = useState<"video" | "audio">("video");
  const [height, setHeight] = useState(480);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const previewRef = useRef<HTMLVideoElement>(null);

  useEffect(() => () => { if (srcUrl) URL.revokeObjectURL(srcUrl); }, [srcUrl]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    setFile(f); setMeta(null); setResult(null); setProgress(0); setStatus("");
    setSrcUrl(URL.createObjectURL(f));
  };

  const onMeta = () => {
    const v = previewRef.current;
    if (!v) return;
    const m = { width: v.videoWidth, height: v.videoHeight, duration: v.duration || 0 };
    setMeta(m);
    const opts = availableResolutions(m.height);
    setHeight(opts[opts.length - 1]);
  };

  const convert = async () => {
    if (!file || !meta || busy) return;
    if (typeof MediaRecorder === "undefined") {
      setStatus("Browser ini tidak mendukung perekaman media. Coba Chrome/Edge terbaru.");
      return;
    }
    setBusy(true); setResult(null); setProgress(0);
    setStatus("Memproses di perangkat Anda… jangan tutup halaman ini.");
    try {
      const video = document.createElement("video");
      video.src = srcUrl; video.muted = false; video.playsInline = true;
      await new Promise<void>((res, rej) => {
        video.onloadedmetadata = () => res();
        video.onerror = () => rej(new Error("File tidak bisa dibaca browser."));
      });

      const stream = new MediaStream();
      let drawTimer = 0;
      if (mode === "video") {
        const size = scaledSize(meta.width, meta.height, height);
        const canvas = document.createElement("canvas");
        canvas.width = size.width; canvas.height = size.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas tidak tersedia.");
        const draw = () => { ctx.drawImage(video, 0, 0, size.width, size.height); drawTimer = requestAnimationFrame(draw); };
        draw();
        canvas.captureStream(30).getVideoTracks().forEach((t) => stream.addTrack(t));
      }

      // Audio lewat WebAudio agar tidak terdengar keras saat proses
      let audioCtx: AudioContext | null = null;
      try {
        audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
      } catch { /* video tanpa audio tetap diproses */ }

      const mime = pickMime(mode === "video" ? VIDEO_MIMES : AUDIO_MIMES,
        (m) => MediaRecorder.isTypeSupported(m));
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

      const done = new Promise<Blob>((res) => {
        recorder.onstop = () => res(new Blob(chunks, { type: recorder.mimeType || mime }));
      });

      const tick = () => {
        if (meta.duration > 0) setProgress(Math.min(100, Math.round((video.currentTime / meta.duration) * 100)));
        if (!video.ended && !video.paused) requestAnimationFrame(tick);
      };

      recorder.start(500);
      await video.play();
      tick();
      await new Promise<void>((res) => { video.onended = () => res(); });
      recorder.stop();
      cancelAnimationFrame(drawTimer);
      const blob = await done;
      if (audioCtx) await audioCtx.close().catch(() => undefined);

      const finalMime = blob.type || mime;
      setResult({
        url: URL.createObjectURL(blob),
        name: outputName(file.name, mode, height, finalMime),
        size: blob.size,
        mime: finalMime,
      });
      setProgress(100);
      setStatus("Selesai. Hasil siap diunduh.");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Gagal memproses file.");
    } finally {
      setBusy(false);
    }
  };

  const options = meta ? availableResolutions(meta.height) : [144, 240, 360, 480, 720];

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-300">← Kembali</Link>
        <h1 className="mt-3 text-xl font-bold">Konverter File Saya</h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Ubah video milik Anda sendiri menjadi video resolusi lebih kecil atau audio.
          File diproses langsung di browser perangkat Anda dan <b className="text-zinc-300">tidak dikirim ke server</b>.
          Gunakan hanya untuk file milik sendiri atau yang Anda punya izin mengolahnya.
        </p>

        <label className="mt-5 block cursor-pointer rounded-2xl bg-zinc-900/60 p-5 text-center ring-1 ring-white/10 hover:ring-violet-500/40">
          <span className="text-sm font-semibold">{file ? file.name : "Pilih file video dari perangkat"}</span>
          <span className="mt-1 block text-xs text-zinc-500">
            {file ? formatBytes(file.size) : "MP4, WebM, MOV yang didukung browser Anda"}
          </span>
          <input type="file" accept="video/*" className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])} />
        </label>

        {srcUrl && (
          <video ref={previewRef} src={srcUrl} controls playsInline onLoadedMetadata={onMeta}
            className="mt-4 max-h-[420px] w-full rounded-2xl bg-black" />
        )}

        {meta && (
          <p className="mt-3 text-xs text-zinc-500">
            Asli: {meta.width}×{meta.height} · {Math.round(meta.duration)} detik
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-zinc-500">Hasil</label>
            <select value={mode} onChange={(e) => setMode(e.target.value as "video" | "audio")}
              className="w-full rounded-xl bg-zinc-900 px-3 py-2.5 text-sm ring-1 ring-white/10">
              <option value="video">Video (MP4/WebM)</option>
              <option value="audio">Audio saja</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-500">Resolusi</label>
            <select value={height} disabled={mode === "audio"}
              onChange={(e) => setHeight(Number(e.target.value))}
              className="w-full rounded-xl bg-zinc-900 px-3 py-2.5 text-sm ring-1 ring-white/10 disabled:opacity-40">
              {options.map((r) => <option key={r} value={r}>{r}p</option>)}
            </select>
          </div>
        </div>

        <button type="button" onClick={convert} disabled={!file || !meta || busy}
          className="mt-5 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-600 py-3 text-sm font-bold disabled:opacity-40">
          {busy ? `Memproses… ${progress}%` : "Proses & Siapkan Unduhan"}
        </button>

        {busy && (
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
            <div className="h-full bg-violet-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}
        <p className="mt-2 text-xs text-zinc-500">
          Proses berjalan sepanjang durasi video (real-time) di perangkat Anda.
          Format hasil mengikuti dukungan browser: MP4 bila didukung, selain itu WebM; audio mengikuti browser.
        </p>
        {status && <p className="mt-3 text-sm text-zinc-300">{status}</p>}

        {result && (
          <div className="mt-5 rounded-2xl bg-zinc-900/60 p-4 ring-1 ring-emerald-500/30">
            <p className="text-sm font-semibold">{result.name}</p>
            <p className="mt-1 text-xs text-zinc-500">{formatBytes(result.size)} · {result.mime || "media"}</p>
            <a href={result.url} download={result.name}
              className="mt-3 block rounded-xl bg-emerald-500 py-2.5 text-center text-sm font-bold text-black">
              Unduh Hasil
            </a>
          </div>
        )}
      </main>
    </div>
  );
}

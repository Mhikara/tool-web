"use client";

import { useState } from "react";
import Link from "next/link";

type Result = { platform: string; url: string; status: "found" | "not_found" | "unknown" };

const LABEL: Record<Result["status"], string> = {
  found: "Tampak terdaftar",
  not_found: "Tidak ditemukan",
  unknown: "Tidak bisa dipastikan (platform memblokir)",
};

export default function CekUsernamePage() {
  const [username, setUsername] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);

  const submit = async () => {
    setBusy(true); setError(""); setResults(null);
    try {
      const res = await fetch("/api/cek-username", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, consent }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Gagal memeriksa.");
      setResults(data.results);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memeriksa.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-300">← Kembali</Link>
        <h1 className="mt-3 text-xl font-bold">Cek Username Saya</h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Periksa apakah username <b className="text-zinc-300">milik Anda sendiri</b> tampak terdaftar
          di beberapa platform publik. Hasil tidak disimpan. Username yang sama belum tentu
          milik orang yang sama, dan platform yang memblokir pemeriksaan ditandai tidak pasti.
        </p>

        <label className="mb-1 mt-5 block text-xs text-zinc-500">Username</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="contoh: Mhikara"
          maxLength={31}
          className="w-full rounded-xl bg-zinc-900 px-3 py-2.5 text-sm ring-1 ring-white/10"
        />

        <label className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-zinc-400">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            Saya menyatakan ini username milik saya sendiri atau brand saya, dan saya
            tidak memakai fitur ini untuk melacak orang lain.
          </span>
        </label>

        <button
          type="button"
          onClick={submit}
          disabled={busy || !consent || username.trim().length < 2}
          className="mt-5 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-600 py-3 text-sm font-bold disabled:opacity-40"
        >
          {busy ? "Memeriksa…" : "Periksa Username Saya"}
        </button>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        {results && (
          <ul className="mt-5 space-y-2">
            {results.map((r) => (
              <li key={r.platform} className="flex items-center justify-between rounded-xl bg-zinc-900/60 px-3 py-2.5 ring-1 ring-white/5">
                <span className="text-sm font-medium">{r.platform}</span>
                <span className="flex items-center gap-3 text-xs text-zinc-400">
                  {LABEL[r.status]}
                  {r.status === "found" && (
                    <a href={r.url} target="_blank" rel="noreferrer" className="text-violet-400 hover:underline">
                      Buka
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

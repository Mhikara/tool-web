"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Provider = "claude" | "gpt";
type Message = { role: "user" | "assistant"; content: string };

const LABEL: Record<Provider, string> = { claude: "Claude", gpt: "GPT" };

export default function AiChatPage() {
  const [provider, setProvider] = useState<Provider>("claude");
  const [configured, setConfigured] = useState<Record<Provider, boolean> | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/ai-chat")
      .then((r) => r.json())
      .then((d) => setConfigured(d.providers ?? null))
      .catch(() => setConfigured(null));
  }, []);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { role: "user" as const, content: text }].slice(-20);
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider, messages: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Gagal menghubungi AI.");
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghubungi AI.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-300">← Kembali</Link>
        <h1 className="mt-3 text-xl font-bold">Chat AI</h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Ngobrol dengan AI mode <b className="text-zinc-300">Claude</b> atau{" "}
          <b className="text-zinc-300">GPT</b>. Riwayat chat tidak disimpan di server,
          hanya ada di halaman ini selama dibuka. Jangan kirim kata sandi, OTP, atau
          API key ke chat. Jawaban AI bisa keliru, periksa lagi hal penting.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2">
          {(Object.keys(LABEL) as Provider[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setProvider(p)}
              className={`rounded-2xl px-3 py-2.5 text-sm font-bold ring-1 ${
                provider === p
                  ? "bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white ring-transparent"
                  : "bg-zinc-900 text-zinc-400 ring-white/10"
              }`}
            >
              {LABEL[p]}
              {configured && (
                <span className="block text-[11px] font-normal opacity-80">
                  {configured[p] ? "Siap dipakai" : "Belum dikonfigurasi"}
                </span>
              )}
            </button>
          ))}
        </div>

        {configured && !configured[provider] && (
          <p className="mt-3 rounded-xl bg-zinc-900/60 px-3 py-2.5 text-xs leading-relaxed text-amber-300 ring-1 ring-white/5">
            Mode AI {LABEL[provider]} belum dikonfigurasi. Pemilik situs perlu memasang{" "}
            {provider === "claude" ? "ANTHROPIC_API_KEY" : "OPENAI_API_KEY"} di Environment
            Variables server (mis. Vercel) agar chat ini bisa dipakai.
          </p>
        )}

        <div className="mt-5 space-y-2">
          {messages.length === 0 && (
            <p className="py-8 text-center text-sm text-zinc-600">
              Belum ada percakapan. Tulis pesan pertama di bawah.
            </p>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`whitespace-pre-wrap rounded-2xl px-3 py-2.5 text-sm leading-relaxed ring-1 ${
                m.role === "user"
                  ? "ml-10 bg-violet-600/20 ring-violet-500/30"
                  : "mr-10 bg-zinc-900/60 ring-white/5"
              }`}
            >
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                {m.role === "user" ? "Anda" : LABEL[provider]}
              </span>
              {m.content}
            </div>
          ))}
          {busy && <p className="text-sm text-zinc-500">{LABEL[provider]} sedang menjawab…</p>}
        </div>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <label className="mb-1 mt-5 block text-xs text-zinc-500">Pesan</label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder={`Tanya ${LABEL[provider]}…`}
          maxLength={4000}
          rows={3}
          className="w-full rounded-xl bg-zinc-900 px-3 py-2.5 text-sm ring-1 ring-white/10"
        />
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => void send()}
            disabled={busy || !input.trim()}
            className="flex-1 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-600 py-3 text-sm font-bold disabled:opacity-40"
          >
            {busy ? "Mengirim…" : `Kirim ke ${LABEL[provider]}`}
          </button>
          <button
            type="button"
            onClick={() => { setMessages([]); setError(""); }}
            disabled={busy || messages.length === 0}
            className="rounded-2xl bg-zinc-900 px-4 py-3 text-sm font-bold text-zinc-300 ring-1 ring-white/10 disabled:opacity-40"
          >
            Hapus chat
          </button>
        </div>
      </main>
    </div>
  );
}

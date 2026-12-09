// Chat AI Claude (Anthropic) dan GPT (OpenAI) lewat API resmi masing-masing.
// API key hanya dibaca di server dari environment variable, tidak pernah
// dikirim ke browser. Riwayat chat tidak disimpan di mana pun; percakapan
// hanya diteruskan ke penyedia pilihan pengguna saat itu juga.

export type AiProvider = "claude" | "gpt";
export type AiMessage = { role: "user" | "assistant"; content: string };

export const AI_PROVIDERS: Record<
  AiProvider,
  { label: string; envKey: string; envModel: string; defaultModel: string }
> = {
  claude: {
    label: "Claude",
    envKey: "ANTHROPIC_API_KEY",
    envModel: "ANTHROPIC_MODEL",
    defaultModel: "claude-sonnet-4-5",
  },
  gpt: {
    label: "GPT",
    envKey: "OPENAI_API_KEY",
    envModel: "OPENAI_MODEL",
    defaultModel: "gpt-4o-mini",
  },
};

export const MAX_MESSAGES = 20;
export const MAX_MESSAGE_CHARS = 4000;
export const MAX_TOTAL_CHARS = 12000;

export function isAiProvider(v: unknown): v is AiProvider {
  return v === "claude" || v === "gpt";
}

/** Validasi riwayat chat dari klien. Mengembalikan null bila tidak valid. */
export function validateMessages(raw: unknown): AiMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_MESSAGES) return null;
  const out: AiMessage[] = [];
  let total = 0;
  for (const m of raw) {
    if (!m || typeof m !== "object") return null;
    const { role, content } = m as { role?: unknown; content?: unknown };
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    const text = content.trim();
    if (!text || text.length > MAX_MESSAGE_CHARS) return null;
    total += text.length;
    if (total > MAX_TOTAL_CHARS) return null;
    out.push({ role, content: text });
  }
  if (out[out.length - 1].role !== "user") return null;
  return out;
}

export type AiChatResult =
  | { ok: true; reply: string; model: string }
  | { ok: false; code: "AI_NOT_CONFIGURED" | "AI_UPSTREAM_ERROR"; message: string };

type Env = Record<string, string | undefined>;

export function providerConfigured(provider: AiProvider, env: Env = process.env): boolean {
  return Boolean(env[AI_PROVIDERS[provider].envKey]?.trim());
}

export async function chatWithAi(
  provider: AiProvider,
  messages: AiMessage[],
  env: Env = process.env,
  fetchFn: typeof fetch = fetch
): Promise<AiChatResult> {
  const cfg = AI_PROVIDERS[provider];
  const apiKey = env[cfg.envKey]?.trim();
  if (!apiKey) {
    return {
      ok: false,
      code: "AI_NOT_CONFIGURED",
      message: `Mode AI ${cfg.label} belum dikonfigurasi. Pemilik situs perlu memasang ${cfg.envKey} di Environment Variables server (mis. Vercel), bukan di chat atau kode.`,
    };
  }
  const model = env[cfg.envModel]?.trim() || cfg.defaultModel;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res =
      provider === "claude"
        ? await fetchFn("https://api.anthropic.com/v1/messages", {
            method: "POST",
            signal: controller.signal,
            headers: {
              "content-type": "application/json",
              "x-api-key": apiKey,
              "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({ model, max_tokens: 1024, messages }),
          })
        : await fetchFn("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            signal: controller.signal,
            headers: {
              "content-type": "application/json",
              authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({ model, max_tokens: 1024, messages }),
          });
    if (!res.ok) {
      // Jangan teruskan isi error penyedia apa adanya; cukup statusnya.
      return {
        ok: false,
        code: "AI_UPSTREAM_ERROR",
        message: `Layanan ${cfg.label} menolak permintaan (status ${res.status}). Periksa API key, kuota, dan nama model di server.`,
      };
    }
    const data = (await res.json().catch(() => null)) as
      | { content?: { type?: string; text?: string }[] }
      | { choices?: { message?: { content?: string } }[] }
      | null;
    const reply =
      provider === "claude"
        ? (data as { content?: { type?: string; text?: string }[] } | null)?.content
            ?.filter((b) => b.type === "text" && typeof b.text === "string")
            .map((b) => b.text)
            .join("\n")
            .trim()
        : (data as { choices?: { message?: { content?: string } }[] } | null)?.choices?.[0]
            ?.message?.content?.trim();
    if (!reply) {
      return {
        ok: false,
        code: "AI_UPSTREAM_ERROR",
        message: `Layanan ${cfg.label} tidak mengembalikan jawaban. Coba lagi sebentar lagi.`,
      };
    }
    return { ok: true, reply, model };
  } catch {
    return {
      ok: false,
      code: "AI_UPSTREAM_ERROR",
      message: `Tidak bisa menghubungi layanan ${cfg.label}. Coba lagi sebentar lagi.`,
    };
  } finally {
    clearTimeout(timer);
  }
}

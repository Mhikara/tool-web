import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/urlGuard";
import { chatWithAi, isAiProvider, providerConfigured, validateMessages } from "@/lib/aiChat";

// Status konfigurasi saja (ada/tidak), nilai API key tidak pernah dikirim.
export async function GET() {
  return NextResponse.json({
    providers: {
      claude: providerConfigured("claude"),
      gpt: providerConfigured("gpt"),
    },
  });
}

export async function POST(req: Request) {
  if (!checkRateLimit(req, "ai-chat", 10, 60000)) {
    return NextResponse.json(
      { error: "Terlalu sering. Tunggu sebentar lalu coba lagi." },
      { status: 429 }
    );
  }
  let body: { provider?: unknown; messages?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
  if (!isAiProvider(body.provider)) {
    return NextResponse.json({ error: "Pilih mode AI Claude atau GPT." }, { status: 400 });
  }
  const messages = validateMessages(body.messages);
  if (!messages) {
    return NextResponse.json(
      { error: "Pesan tidak valid atau terlalu panjang (maks 20 pesan, 4000 karakter per pesan)." },
      { status: 400 }
    );
  }
  // Riwayat chat tidak disimpan; hanya diteruskan ke penyedia pilihan pengguna.
  const result = await chatWithAi(body.provider, messages);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.message, code: result.code },
      { status: result.code === "AI_NOT_CONFIGURED" ? 503 : 502 }
    );
  }
  return NextResponse.json({ reply: result.reply, model: result.model, provider: body.provider });
}

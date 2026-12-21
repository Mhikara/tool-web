import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/urlGuard";
import { parseImageDataUrl, validateGenerate } from "@/lib/imageGenerator";

// Vercel serverless: runtime Node, tanpa filesystem persisten; riwayat di
// perangkat pengguna. maxDuration mengikuti batas paket Vercel CEO.
export const runtime = "nodejs";
export const maxDuration = 120;

// AI Image Generator: API key hanya dibaca dari Environment Variables
// server (OPENAI_API_KEY, model opsional OPENAI_IMAGE_MODEL). Nilai key
// tidak pernah dikirim ke browser, ditulis di kode, atau dicatat di log.
// Tanpa key, endpoint menjawab jujur 503 "belum tersedia" — tanpa hasil
// simulasi/palsu.

function configured() {
  return Boolean(process.env.OPENAI_API_KEY || process.env.POLLINATIONS_API_KEY);
}

// Pola provider Pollinations diadaptasi dari its3li/Imagio (MIT, Ali Mahmoud):
// prompt di-encode ke image.pollinations.ai dengan seed + safe=true, key
// hanya dari env server. Lihat docs/ai-image-generator-sumber.md.
async function generateViaPollinations(prompt: string, size: string, count: number, seed: unknown) {
  const [width, height] = size.split("x");
  const images: string[] = [];
  for (let i = 0; i < count; i++) {
    const params = new URLSearchParams({
      model: process.env.POLLINATIONS_IMAGE_MODEL || "zimage",
      width, height, safe: "true", nologo: "true", private: "true",
    });
    const seedNum = Number(seed);
    if (Number.isInteger(seedNum)) params.append("seed", String(seedNum + i));
    const res = await fetch(
      `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params}`,
      {
        headers: { Authorization: `Bearer ${process.env.POLLINATIONS_API_KEY}` },
        signal: AbortSignal.timeout(120000),
      },
    );
    if (!res.ok) throw new Error(`pollinations ${res.status}`);
    const type = res.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await res.arrayBuffer());
    images.push(`data:${type};base64,${buf.toString("base64")}`);
  }
  return images;
}

export async function GET() {
  return NextResponse.json({
    configured: configured(),
    provider: process.env.OPENAI_API_KEY ? "openai" : process.env.POLLINATIONS_API_KEY ? "pollinations" : null,
    model: process.env.OPENAI_API_KEY
      ? process.env.OPENAI_IMAGE_MODEL || "gpt-image-1"
      : process.env.POLLINATIONS_IMAGE_MODEL || "zimage",
  });
}

export async function POST(req: Request) {
  if (!checkRateLimit(req, "image-generator", 3, 60000)) {
    return NextResponse.json(
      { error: "Terlalu sering. Tunggu sebentar lalu coba lagi." },
      { status: 429 },
    );
  }
  if (!configured()) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "AI Image Generator belum tersedia: OPENAI_API_KEY atau POLLINATIONS_API_KEY belum dipasang di Environment Variables server. Fitur pendukung lokal (upload, prompt, riwayat) tetap bisa dipakai.",
      },
      { status: 503 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const hasImage = typeof body.image === "string" && body.image.length > 0;
  const valid = validateGenerate({
    modeId: body.modeId,
    prompt: body.prompt,
    negative: body.negative,
    style: body.style,
    ratio: body.ratio,
    count: body.count,
    seed: body.seed,
    hasImage,
  });
  if ("error" in valid) {
    return NextResponse.json({ error: valid.error }, { status: 400 });
  }

  // Mode generate tanpa gambar referensi bisa memakai Pollinations bila
  // OPENAI_API_KEY belum ada. Mode edit butuh model edit OpenAI.
  if (!process.env.OPENAI_API_KEY && valid.mode.kind === "generate") {
    try {
      const images = await generateViaPollinations(valid.prompt, valid.size, valid.count, body.seed);
      return NextResponse.json({ images, mode: valid.mode.id, model: process.env.POLLINATIONS_IMAGE_MODEL || "zimage" });
    } catch {
      return NextResponse.json(
        { error: "Layanan AI gambar (Pollinations) gagal. Periksa key/kuota lalu coba lagi." },
        { status: 502 },
      );
    }
  }
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { configured: false, error: "Mode edit gambar butuh OPENAI_API_KEY di Environment Variables server; provider Pollinations yang terpasang hanya untuk membuat gambar dari teks." },
      { status: 503 },
    );
  }
  const model = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
  const headers = { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` };
  let upstream: Response;
  try {
    if (valid.mode.kind === "edit") {
      const parsed = parseImageDataUrl(body.image);
      if ("error" in parsed) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }
      const form = new FormData();
      form.append("model", model);
      form.append("prompt", valid.prompt);
      form.append("n", String(valid.count));
      form.append("size", valid.size);
      if (valid.mode.id === "background-remover") {
        form.append("background", "transparent");
        form.append("output_format", "png");
      }
      const ext = parsed.type === "image/jpeg" ? "jpg" : parsed.type.split("/")[1];
      form.append(
        "image",
        new Blob([new Uint8Array(parsed.bytes)], { type: parsed.type }),
        `referensi.${ext}`,
      );
      upstream = await fetch("https://api.openai.com/v1/images/edits", {
        method: "POST",
        headers,
        body: form,
        signal: AbortSignal.timeout(120000),
      });
    } else {
      upstream = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          prompt: valid.prompt,
          n: valid.count,
          size: valid.size,
        }),
        signal: AbortSignal.timeout(120000),
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Gagal menghubungi layanan AI gambar. Coba lagi sebentar." },
      { status: 502 },
    );
  }

  if (!upstream.ok) {
    // Jangan teruskan isi error upstream apa adanya (bisa memuat detail akun).
    return NextResponse.json(
      {
        error:
          upstream.status === 401 || upstream.status === 403
            ? "API key/model gambar belum valid atau belum punya akses. Periksa Environment Variables server."
            : upstream.status === 429
              ? "Kuota/rate limit layanan AI gambar tercapai. Coba lagi nanti."
              : "Layanan AI gambar menolak permintaan ini. Coba ubah prompt/gambar.",
      },
      { status: 502 },
    );
  }

  const data = (await upstream.json().catch(() => null)) as {
    data?: { b64_json?: string; url?: string }[];
  } | null;
  const images = (data?.data ?? [])
    .map((item) =>
      item.b64_json ? `data:image/png;base64,${item.b64_json}` : item.url,
    )
    .filter((src): src is string => Boolean(src));
  if (images.length === 0) {
    return NextResponse.json(
      { error: "Layanan AI gambar tidak mengembalikan gambar." },
      { status: 502 },
    );
  }
  // Hasil tidak disimpan di server; riwayat/favorit hanya di perangkat pengguna.
  return NextResponse.json({ images, mode: valid.mode.id, model });
}

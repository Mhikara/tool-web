import { NextRequest, NextResponse } from "next/server";
import ffmpeg from "../../../../../lib/ffmpeg";
import fs from "fs";
import os from "os";
import path from "path";
import { safeFetchBuffer, checkRateLimit, UrlGuardError } from "@/lib/urlGuard";


export async function POST(req: NextRequest) {
  const tempDir = os.tmpdir();
  const inputPath = path.join(tempDir, `ig-in-${Date.now()}.mp4`);
  const outputPath = path.join(tempDir, `ig-out-${Date.now()}.mp3`);

  try {
    const { videoUrl } = await req.json();
    if (!videoUrl) {
      return NextResponse.json({ error: "URL video wajib diisi" }, { status: 400 });
    }

    if (!checkRateLimit(req, "instagram-audio", 10)) {
      return NextResponse.json({ error: "Terlalu banyak permintaan" }, { status: 429 });
    }
    const { buffer } = await safeFetchBuffer(videoUrl, {
      maxBytes: 50 * 1024 * 1024,
      timeoutMs: 30000,
      contentTypePrefixes: ["video/", "application/octet-stream"],
    });
    fs.writeFileSync(inputPath, buffer);

    await new Promise<void>((resolve, reject) => {
      ffmpeg(inputPath)
        .noVideo()
        .audioCodec("libmp3lame")
        .save(outputPath)
        .on("end", () => resolve())
        .on("error", (err) => reject(err));
    });

    const audioBuffer = fs.readFileSync(outputPath);
    fs.unlinkSync(inputPath);
    fs.unlinkSync(outputPath);

    return new NextResponse(audioBuffer, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Disposition": `attachment; filename="instagram-audio.mp3"`,
      },
    });
  } catch (err) {
    console.error(err);
    try { if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath); } catch {}
    try { if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath); } catch {}
    const status = err instanceof UrlGuardError ? err.status : 500;
    const message = err instanceof UrlGuardError ? err.message : "Gagal mengekstrak audio";
    return NextResponse.json({ error: message }, { status });
  }
}

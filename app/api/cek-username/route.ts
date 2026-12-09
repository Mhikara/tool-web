import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/urlGuard";
import { checkUsername, normalizeUsername } from "@/lib/usernameCheck";

export async function POST(req: Request) {
  if (!checkRateLimit(req, "cek-username", 5, 60000)) {
    return NextResponse.json(
      { error: "Terlalu sering. Tunggu sebentar lalu coba lagi." },
      { status: 429 }
    );
  }
  let body: { username?: unknown; consent?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
  if (body.consent !== true) {
    return NextResponse.json(
      { error: "Centang persetujuan bahwa ini username milik Anda sendiri." },
      { status: 400 }
    );
  }
  const username = normalizeUsername(body.username);
  if (!username) {
    return NextResponse.json(
      { error: "Username hanya huruf, angka, titik, strip, garis bawah (2-30 karakter)." },
      { status: 400 }
    );
  }
  const results = await checkUsername(username);
  // Hasil tidak disimpan; hanya dikembalikan ke pengguna saat itu juga.
  return NextResponse.json({ username, results });
}

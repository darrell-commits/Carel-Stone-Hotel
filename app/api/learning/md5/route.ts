import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

export async function POST(request: Request) {
  const parsed = z.object({ text: z.string().max(500) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Masukkan teks dengan panjang maksimal 500 karakter." }, { status: 400 });
  const digest = createHash("md5").update(parsed.data.text, "utf8").digest("hex");
  return NextResponse.json({ algorithm: "MD5", digest, warning: "Hanya untuk demonstrasi. MD5 tidak aman untuk kata sandi atau data sensitif." });
}

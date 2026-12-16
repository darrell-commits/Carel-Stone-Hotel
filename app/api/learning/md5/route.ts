import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

export async function POST(request: Request) {
  const parsed = z.object({ text: z.string().max(500) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter text with a maximum length of 500 characters." }, { status: 400 });
  const digest = createHash("md5").update(parsed.data.text, "utf8").digest("hex");
  return NextResponse.json({ algorithm: "MD5", digest, warning: "Demonstration only. MD5 is not safe for passwords or security-sensitive data." });
}

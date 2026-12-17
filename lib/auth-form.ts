import { NextResponse } from "next/server";

export async function readAuthRequest(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0];
  if (contentType === "application/x-www-form-urlencoded" || contentType === "multipart/form-data") {
    const formData = await request.formData().catch(() => null);
    return { isForm: true, body: formData ? Object.fromEntries(formData.entries()) : null };
  }
  return { isForm: false, body: await request.json().catch(() => null) as unknown };
}

export function safeInternalPath(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }
  try {
    const url = new URL(value, "http://carel-stone.invalid");
    return url.origin === "http://carel-stone.invalid" ? `${url.pathname}${url.search}${url.hash}` : null;
  } catch {
    return null;
  }
}

export function authFormRedirect(request: Request, path: string, error?: string) {
  const url = new URL(path, request.url);
  if (error) url.searchParams.set("error", error);
  return NextResponse.redirect(url, 303);
}

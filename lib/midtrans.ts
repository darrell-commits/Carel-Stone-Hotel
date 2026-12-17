import "server-only";

type MidtransConfig = {
  serverKey: string;
  clientKey: string | null;
  isProduction: boolean;
  appUrl: string;
};

type MidtransConfigResult = { ok: true; config: MidtransConfig } | { ok: false; error: string };
type MidtransSignatureConfigResult = { ok: true; signatureSecret: string } | { ok: false; error: string };

export function getMidtransConfig(validateClientKey = false): MidtransConfigResult {
  const isProductionValue = process.env.MIDTRANS_IS_PRODUCTION || "false";
  if (isProductionValue !== "true" && isProductionValue !== "false") {
    return { ok: false, error: "MIDTRANS_IS_PRODUCTION harus bernilai true atau false." };
  }

  const isProduction = isProductionValue === "true";
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return { ok: false, error: "MIDTRANS_SERVER_KEY belum dikonfigurasi." };

  const serverPrefix = isProduction ? "Mid-server-" : "SB-Mid-server-";
  if (!serverKey.startsWith(serverPrefix)) {
    return {
      ok: false,
      error: `MIDTRANS_SERVER_KEY harus menggunakan Server Key ${isProduction ? "produksi" : "sandbox"} yang sesuai dengan MIDTRANS_IS_PRODUCTION.`,
    };
  }

  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || null;
  const clientPrefix = isProduction ? "Mid-client-" : "SB-Mid-client-";
  if (validateClientKey && clientKey && !clientKey.startsWith(clientPrefix)) {
    return {
      ok: false,
      error: `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY harus sesuai dengan lingkungan ${isProduction ? "produksi" : "sandbox"}.`,
    };
  }

  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  try {
    const parsedUrl = new URL(appUrl);
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") throw new Error();
  } catch {
    return { ok: false, error: "APP_URL harus berupa URL HTTP atau HTTPS yang valid." };
  }

  return { ok: true, config: { serverKey, clientKey, isProduction, appUrl } };
}

export function getMidtransSignatureConfig(): MidtransSignatureConfigResult {
  const isProductionValue = process.env.MIDTRANS_IS_PRODUCTION || "false";
  if (isProductionValue !== "true" && isProductionValue !== "false") {
    return { ok: false, error: "MIDTRANS_IS_PRODUCTION harus bernilai true atau false." };
  }

  const signatureSecret = process.env.MIDTRANS_SIGNATURE_SECRET_KEY;
  if (!signatureSecret) {
    return { ok: false, error: "MIDTRANS_SIGNATURE_SECRET_KEY belum dikonfigurasi." };
  }
  const expectedPrefix = isProductionValue === "true" ? "Mid-server-" : "SB-Mid-server-";
  if (!signatureSecret.startsWith(expectedPrefix)) {
    return { ok: false, error: "MIDTRANS_SIGNATURE_SECRET_KEY tidak sesuai dengan MIDTRANS_IS_PRODUCTION." };
  }
  return { ok: true, signatureSecret };
}

export function midtransErrorMessage(body: string, secrets: Array<string | null | undefined>) {
  let detail = "";
  try {
    const parsed = JSON.parse(body) as Record<string, unknown>;
    const values = [parsed.error_messages, parsed.errors, parsed.status_message, parsed.message];
    detail = values.map(messageText).filter(Boolean).join("; ");
  } catch {
    detail = body;
  }

  for (const secret of secrets) {
    if (secret) detail = detail.replaceAll(secret, "[redacted]");
  }
  detail = detail
    .replace(/(?:SB-)?Mid-(?:server|client)-[A-Za-z0-9._~-]+/gi, "[redacted]")
    .replace(/[\r\n\t]+/g, " ")
    .trim();

  return detail ? detail.slice(0, 400) : "Midtrans tidak mengirimkan detail kesalahan.";
}

function messageText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(messageText).filter(Boolean).join("; ");
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return messageText(object.message ?? object.error ?? "");
  }
  return "";
}

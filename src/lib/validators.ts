import { z } from "zod";

export const MAX_URL_LENGTH = 2048;

const DANGEROUS_SCHEME_REGEX =
  /^(javascript|data|vbscript|file|ftp|blob|about|chrome|mailto|tel):/i;
const HAS_SCHEME_REGEX = /^[a-z][a-z0-9+.-]*:\/\//i;
const CONTAINS_WHITESPACE_REGEX = /\s/;

export const scanRequestSchema = z.object({
  url: z
    .string({ error: "URL harus berupa teks." })
    .trim()
    .min(1, "Masukkan tautan terlebih dahulu.")
    .max(MAX_URL_LENGTH, `Panjang URL maksimal ${MAX_URL_LENGTH} karakter.`),
});

export interface NormalizedUrlSuccess {
  ok: true;
  inputUrl: string;
  normalizedUrl: string;
  parsed: URL;
  addedScheme: boolean;
}

export interface NormalizedUrlFailure {
  ok: false;
  error: string;
}

export type NormalizedUrlResult = NormalizedUrlSuccess | NormalizedUrlFailure;

function looksLikeValidHost(hostname: string): boolean {
  if (!hostname || hostname.length > 253) return false;
  if (hostname === "localhost") return true;
  if (hostname.startsWith("[") && hostname.endsWith("]")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return true;
  if (!hostname.includes(".")) return false;
  if (hostname.startsWith(".") || hostname.endsWith(".")) return false;
  if (hostname.includes("..")) return false;
  return /^[a-z0-9.-]+$/i.test(hostname);
}

export function normalizeAndValidateUrl(rawInput: string): NormalizedUrlResult {
  const inputUrl = rawInput.trim();

  if (!inputUrl) {
    return { ok: false, error: "Masukkan tautan yang ingin diperiksa." };
  }

  if (inputUrl.length > MAX_URL_LENGTH) {
    return {
      ok: false,
      error: `Panjang URL melebihi batas ${MAX_URL_LENGTH} karakter.`,
    };
  }

  if (CONTAINS_WHITESPACE_REGEX.test(inputUrl)) {
    return {
      ok: false,
      error: "Format tautan tidak valid karena mengandung spasi.",
    };
  }

  if (DANGEROUS_SCHEME_REGEX.test(inputUrl)) {
    return {
      ok: false,
      error: "Skema tautan tidak didukung. Gunakan tautan http:// atau https://.",
    };
  }

  const hasScheme = HAS_SCHEME_REGEX.test(inputUrl);
  const candidate = hasScheme ? inputUrl : `https://${inputUrl}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: "Format tautan tidak valid. Contoh: https://example.com",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      error: "Hanya protokol http:// dan https:// yang diizinkan.",
    };
  }

  if (!looksLikeValidHost(parsed.hostname)) {
    return {
      ok: false,
      error: "Nama domain tidak valid. Pastikan domain ditulis lengkap.",
    };
  }

  return {
    ok: true,
    inputUrl,
    normalizedUrl: parsed.toString(),
    parsed,
    addedScheme: !hasScheme,
  };
}

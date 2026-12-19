import type { RedirectHop, ScanIndicator } from "@/types/scan";
import { assertSafeTargetUrl } from "./ssrfGuard";

const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_MAX_REDIRECTS = 5;

const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);
const RISKY_DOWNLOAD_CONTENT_TYPES = [
  "application/vnd.android.package-archive",
  "application/x-msdownload",
  "application/x-msi",
  "application/x-executable",
  "application/x-dosexec",
  "application/java-archive",
];
const RISKY_ATTACHMENT_EXT_REGEX =
  /\.(apk|xapk|apks|aab|exe|msi|scr|bat|cmd|vbs|hta|ps1|jar|sh|dex)(?:["'\s;]|$)/i;

function detectRiskyDownloadHeaders(response: Response): ScanIndicator | null {
  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  const contentDisposition = response.headers.get("content-disposition") ?? "";

  const matchedType = RISKY_DOWNLOAD_CONTENT_TYPES.find((t) =>
    contentType.includes(t)
  );
  if (matchedType) {
    const isApk = matchedType.includes("android.package-archive");
    return {
      id: "download-executable-header",
      category: "transport",
      title: isApk
        ? "Server mengirimkan unduhan aplikasi Android (APK)"
        : "Server mengirimkan file eksekusi berbahaya",
      status: "danger",
      scoreDelta: 50,
      summary:
        "Header respons server memaksa pengunduhan file instalasi atau program meski URL tidak menampilkan ekstensinya.",
      detail: `Content-Type: ${contentType}${contentDisposition ? ` | Content-Disposition: ${contentDisposition}` : ""}`,
    };
  }

  const extMatch = contentDisposition.match(RISKY_ATTACHMENT_EXT_REGEX);
  if (contentDisposition.toLowerCase().includes("attachment") && extMatch) {
    return {
      id: "download-executable-header",
      category: "transport",
      title: `Server memicu unduhan file .${extMatch[1].toLowerCase()}`,
      status: "danger",
      scoreDelta: 45,
      summary:
        "Server mengarahkan browser mengunduh file instalasi atau skrip yang berisiko meretas perangkat.",
      detail: `Content-Disposition: ${contentDisposition}`,
    };
  }

  return null;
}

export interface RedirectTraceResult {
  hops: RedirectHop[];
  finalUrl: string;
  finalParsed: URL;
  indicators: ScanIndicator[];
  error?: string;
  blockedBySsrf?: boolean;
}

function getPositiveIntEnv(value: string | undefined, fallback: number, max: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (Number.isNaN(parsed) || parsed <= 0) return fallback;
  return Math.min(parsed, max);
}

async function fetchHopHeaders(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // Prefer HEAD to avoid downloading large bodies; fall back to GET if HEAD is disallowed.
    const headResponse = await fetch(url, {
      method: "HEAD",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent": "LinkGuard-Scanner/1.0 (+safe-link-check)",
      },
    });

    if (headResponse.status === 405 || headResponse.status === 501 || headResponse.status === 403) {
      const getResponse = await fetch(url, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "LinkGuard-Scanner/1.0 (+safe-link-check)",
        },
      });
      await getResponse.body?.cancel();
      return getResponse;
    }

    await headResponse.body?.cancel();
    return headResponse;
  } finally {
    clearTimeout(timer);
  }
}

export async function traceRedirects(startUrl: URL): Promise<RedirectTraceResult> {
  const timeoutMs = getPositiveIntEnv(
    process.env.SCAN_TIMEOUT_MS,
    DEFAULT_TIMEOUT_MS,
    5000
  );
  const maxRedirects = getPositiveIntEnv(
    process.env.SCAN_MAX_REDIRECTS,
    DEFAULT_MAX_REDIRECTS,
    5
  );

  const hops: RedirectHop[] = [];
  const indicators: ScanIndicator[] = [];
  const visited = new Set<string>();

  let currentUrl = startUrl;
  let errorMessage: string | undefined;
  let blockedBySsrf = false;

  const startedAt = Date.now();

  for (let hopIndex = 0; hopIndex <= maxRedirects; hopIndex++) {
    const remainingMs = timeoutMs - (Date.now() - startedAt);
    if (remainingMs <= 100) {
      errorMessage = "Batas waktu pelacakan redirect (5 detik) tercapai.";
      break;
    }

    const currentHref = currentUrl.toString();
    if (visited.has(currentHref)) {
      errorMessage = "Terdeteksi putaran redirect berulang.";
      indicators.push({
        id: "redirect-loop",
        category: "redirect",
        title: "Terdeteksi putaran redirect",
        status: "warning",
        scoreDelta: 15,
        summary: "Tautan mengarahkan kembali ke alamat yang sudah pernah dilewati.",
        detail: `Alamat berulang: ${currentHref}`,
      });
      break;
    }
    visited.add(currentHref);

    // Check SSRF guard before every single hop to block open redirects to internal targets.
    const safety = await assertSafeTargetUrl(currentUrl);
    if (!safety.allowed) {
      blockedBySsrf = true;
      errorMessage = safety.reason ?? "Target redirect diblokir demi keamanan.";
      hops.push({
        step: hopIndex + 1,
        url: currentHref,
        hostname: currentUrl.hostname,
        protocol: currentUrl.protocol.replace(":", ""),
        statusCode: null,
        latencyMs: 0,
        note: "Diblokir oleh proteksi SSRF",
      });
      indicators.push({
        id: "ssrf-redirect-blocked",
        category: "redirect",
        title: "Redirect ke jaringan lokal diblokir",
        status: "danger",
        scoreDelta: 40,
        summary: "Tautan mencoba mengalihkan koneksi ke alamat internal atau lokal.",
        detail: errorMessage,
      });
      break;
    }

    const hopStart = Date.now();
    try {
      const response = await fetchHopHeaders(currentHref, Math.min(remainingMs, timeoutMs));
      const latencyMs = Date.now() - hopStart;
      const location = response.headers.get("location") ?? undefined;
      const isRedirect = REDIRECT_STATUS_CODES.has(response.status) && Boolean(location);

      hops.push({
        step: hopIndex + 1,
        url: currentHref,
        hostname: currentUrl.hostname,
        protocol: currentUrl.protocol.replace(":", ""),
        statusCode: response.status,
        latencyMs,
        location: isRedirect ? location : undefined,
        note: isRedirect
          ? "Mengarahkan ke tautan berikutnya"
          : hopIndex === 0
            ? "Tujuan akhir langsung"
            : "Tujuan akhir",
      });

      if (!isRedirect || !location) {
        const downloadIndicator = detectRiskyDownloadHeaders(response);
        if (downloadIndicator) {
          indicators.push(downloadIndicator);
        }
        break;
      }

      if (hopIndex === maxRedirects) {
        errorMessage = `Batas maksimal ${maxRedirects} lompatan redirect tercapai.`;
        indicators.push({
          id: "redirect-limit",
          category: "redirect",
          title: "Rantai redirect terlalu panjang",
          status: "warning",
          scoreDelta: 20,
          summary: `Tautan melakukan lebih dari ${maxRedirects} pengalihan berturut-turut.`,
          detail: "Rantai pengalihan panjang sering digunakan untuk menyulitkan pelacakan tujuan asli.",
        });
        break;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        errorMessage = "Header lokasi redirect tidak valid.";
        break;
      }

      currentUrl = nextUrl;
    } catch (err) {
      const latencyMs = Date.now() - hopStart;
      const isAbort = err instanceof Error && err.name === "AbortError";
      errorMessage = isAbort
        ? "Koneksi melewati batas waktu 5 detik."
        : "Domain tujuan tidak dapat dijangkau saat pelacakan.";

      hops.push({
        step: hopIndex + 1,
        url: currentHref,
        hostname: currentUrl.hostname,
        protocol: currentUrl.protocol.replace(":", ""),
        statusCode: null,
        latencyMs,
        note: isAbort ? "Timeout" : "Tidak dapat dijangkau",
      });

      indicators.push({
        id: "unreachable-target",
        category: "redirect",
        title: isAbort
          ? "Server tujuan terlalu lambat merespons"
          : "Tautan tidak dapat dijangkau",
        status: "info",
        scoreDelta: 5,
        summary: isAbort
          ? "Permintaan ke server tujuan dihentikan setelah 5 detik. Analisis heuristik lokal tetap ditampilkan."
          : "Server tujuan gagal dihubungi (domain mungkin tidak aktif atau membatasi permintaan otomatis). Analisis heuristik lokal tetap ditampilkan.",
        detail: `Alamat yang dicoba: ${currentHref}`,
      });
      break;
    }
  }

  const redirectCount = Math.max(0, hops.filter((h) => h.location).length);
  const crossDomainRedirect =
    hops.length >= 2 &&
    hops[0].hostname.toLowerCase() !== hops[hops.length - 1].hostname.toLowerCase();

  if (crossDomainRedirect) {
    indicators.push({
      id: "cross-domain-redirect",
      category: "redirect",
      title: "Redirect berpindah ke domain berbeda",
      status: redirectCount >= 2 ? "warning" : "info",
      scoreDelta: redirectCount >= 2 ? 15 : 8,
      summary: `Tautan dialihkan dari ${hops[0].hostname} menuju ${hops[hops.length - 1].hostname}.`,
      detail: "Pastikan domain tujuan akhir memang layanan yang Anda harapkan.",
    });
  } else if (redirectCount === 0 && !errorMessage) {
    indicators.push({
      id: "no-redirect",
      category: "redirect",
      title: "Tidak ada pengalihan domain tersembunyi",
      status: "pass",
      scoreDelta: 0,
      summary: "Tautan langsung mengarah ke tujuan akhir tanpa rantai redirect.",
    });
  }

  return {
    hops,
    finalUrl: currentUrl.toString(),
    finalParsed: currentUrl,
    indicators,
    error: errorMessage,
    blockedBySsrf,
  };
}

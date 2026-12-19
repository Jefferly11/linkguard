import net from "node:net";
import type { ScanIndicator, UrlAnatomy } from "@/types/scan";

const POPULAR_BRANDS = [
  "bca",
  "klikbca",
  "mandiri",
  "bri",
  "brimo",
  "bni",
  "bsi",
  "cimb",
  "dana",
  "ovo",
  "gopay",
  "shopeepay",
  "shopee",
  "tokopedia",
  "bukalapak",
  "blibli",
  "lazada",
  "google",
  "gmail",
  "youtube",
  "whatsapp",
  "telegram",
  "instagram",
  "facebook",
  "tiktok",
  "microsoft",
  "apple",
  "paypal",
  "netflix",
  "pajak",
  "djp",
  "bpjs",
  "kemkes",
  "jne",
  "jnt",
  "posindonesia",
];

const OFFICIAL_EXACT_DOMAINS = new Set([
  "bca.co.id",
  "klikbca.com",
  "bankmandiri.co.id",
  "bri.co.id",
  "bni.co.id",
  "bankbsi.co.id",
  "cimbniaga.co.id",
  "dana.id",
  "ovo.id",
  "gopay.co.id",
  "shopee.co.id",
  "tokopedia.com",
  "bukalapak.com",
  "blibli.com",
  "lazada.co.id",
  "google.com",
  "google.co.id",
  "gmail.com",
  "youtube.com",
  "whatsapp.com",
  "telegram.org",
  "instagram.com",
  "facebook.com",
  "tiktok.com",
  "microsoft.com",
  "apple.com",
  "paypal.com",
  "netflix.com",
  "pajak.go.id",
  "bpjs-kesehatan.go.id",
  "kemkes.go.id",
  "jne.co.id",
  "jet.co.id",
  "posindonesia.co.id",
]);

const SENSITIVE_KEYWORDS = [
  "login",
  "signin",
  "verifikasi",
  "verify",
  "update",
  "perbarui",
  "akun",
  "account",
  "password",
  "pin",
  "otp",
  "bank",
  "klik",
  "hadiah",
  "menang",
  "undian",
  "klaim",
  "claim",
  "bonus",
  "promo",
  "undangan",
  "pernikahan",
  "tilang",
  "etle",
  "resi",
  "paket",
  "kurir",
  "bansos",
  "kuota",
  "pulsa",
  "download",
  "unduh",
  "install",
  "aplikasi",
  "blokir",
  "suspend",
  "reset",
  "confirm",
  "konfirmasi",
  "invoice",
  "tagihan",
];

const MOBILE_INSTALLER_EXT_REGEX = /\.(apk|xapk|apks|aab)(?:$|[?#&/])/i;
const DESKTOP_EXECUTABLE_EXT_REGEX =
  /\.(exe|msi|scr|bat|cmd|vbs|vbe|hta|ps1|jar|dmg|pkg|sh|dex)(?:$|[?#&/])/i;
const DOUBLE_EXTENSION_REGEX =
  /\.(pdf|jpg|jpeg|png|gif|webp|doc|docx|xls|xlsx|txt|zip|rar)\.(apk|xapk|apks|aab|exe|msi|scr|bat|cmd|vbs|hta|ps1|jar|sh)(?:$|[?#&/])/i;
const SHORT_BRANDS = new Set(["bca", "bri", "bni", "bsi", "jne", "jnt", "ovo", "djp"]);

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "s.id",
  "cutt.ly",
  "is.gd",
  "rb.gy",
  "shorturl.at",
  "tiny.cc",
  "ow.ly",
  "lnkd.in",
  "bit.do",
]);

const HIGH_ABUSE_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "gq",
  "tk",
  "ml",
  "cf",
  "ga",
  "buzz",
  "work",
  "zip",
  "mov",
  "rest",
  "cfd",
  "sbs",
  "icu",
  "kim",
]);

const MULTI_PART_TLDS = new Set([
  "co.id",
  "go.id",
  "ac.id",
  "or.id",
  "sch.id",
  "net.id",
  "web.id",
  "co.uk",
  "org.uk",
  "com.au",
  "com.sg",
  "com.my",
]);

export function splitHostname(hostname: string): {
  subdomain: string;
  domain: string;
  sld: string;
  tld: string;
} {
  const clean = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (net.isIP(clean) !== 0) {
    return { subdomain: "", domain: clean, sld: clean, tld: "" };
  }

  const parts = clean.split(".").filter(Boolean);
  if (parts.length <= 1) {
    return { subdomain: "", domain: clean, sld: clean, tld: "" };
  }

  const lastTwo = parts.slice(-2).join(".");
  if (MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3) {
    return {
      subdomain: parts.slice(0, -3).join("."),
      domain: parts.slice(-3).join("."),
      sld: parts[parts.length - 3],
      tld: lastTwo,
    };
  }

  return {
    subdomain: parts.slice(0, -2).join("."),
    domain: lastTwo,
    sld: parts[parts.length - 2],
    tld: parts[parts.length - 1],
  };
}

export function extractUrlAnatomy(url: URL): UrlAnatomy {
  const { subdomain, domain } = splitHostname(url.hostname);
  return {
    scheme: url.protocol.replace(":", ""),
    usernamePresent: Boolean(url.username || url.password),
    subdomain,
    domain,
    port: url.port,
    path: url.pathname || "/",
    queryPresent: url.search.length > 1,
  };
}

function normalizeHomoglyphs(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/-/g, "");
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function detectBrandImpersonation(
  hostname: string,
  domain: string,
  sld: string
): { brand: string; reason: string; severity: "danger" | "warning" } | null {
  if (OFFICIAL_EXACT_DOMAINS.has(domain)) return null;

  const normalizedSld = normalizeHomoglyphs(sld);
  const normalizedHost = normalizeHomoglyphs(hostname);
  const compactSld = sld.toLowerCase().replace(/-/g, "");

  for (const brand of POPULAR_BRANDS) {
    if (brand.length < 3) continue;

    // Separated-letter tricks like "b-c-a-klik-verifikasi"
    if (compactSld.includes(brand) && !sld.toLowerCase().includes(brand)) {
      return {
        brand,
        reason: `Domain menyamarkan nama "${brand}" dengan tanda hubung.`,
        severity: "danger",
      };
    }

    // Homoglyph substitution like "b4nk" or "g00gle"
    if (
      normalizedSld === brand &&
      sld.toLowerCase() !== brand
    ) {
      return {
        brand,
        reason: `Domain menggunakan substitusi karakter mirip untuk meniru "${brand}".`,
        severity: "danger",
      };
    }

    // Close edit distance on longer brand names
    if (brand.length >= 5) {
      const dist = levenshtein(normalizedSld, brand);
      if (dist === 1) {
        return {
          brand,
          reason: `Ejaan domain sangat mirip dengan merek "${brand}" (indikasi typosquatting).`,
          severity: "danger",
        };
      }
    }

    // Short brands must appear as isolated tokens to avoid false positives like "bright".
    if (SHORT_BRANDS.has(brand)) {
      const tokenRegex = new RegExp(`(?:^|[-.])${brand}(?:$|[-.])`, "i");
      if (tokenRegex.test(hostname)) {
        return {
          brand,
          reason: `Nama merek "${brand.toUpperCase()}" muncul di domain tidak resmi (${domain}).`,
          severity: "warning",
        };
      }
      continue;
    }

    // Brand keyword embedded inside unrelated domain or subdomain
    if (
      (sld.toLowerCase().includes(brand) || normalizedHost.includes(`${brand}-`)) &&
      brand.length >= 4
    ) {
      return {
        brand,
        reason: `Nama merek "${brand}" muncul di domain tidak resmi (${domain}).`,
        severity: "warning",
      };
    }
  }

  return null;
}

export function analyzeUrlHeuristics(url: URL): ScanIndicator[] {
  const indicators: ScanIndicator[] = [];
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const { subdomain, domain, sld, tld } = splitHostname(hostname);
  const isIpAddress = net.isIP(hostname) !== 0;

  // 1. Direct IP address instead of domain
  if (isIpAddress) {
    indicators.push({
      id: "direct-ip",
      category: "domain",
      title: "Menggunakan alamat IP langsung",
      status: "danger",
      scoreDelta: 35,
      summary:
        "Tautan mengarah langsung ke alamat IP alih-alih nama domain resmi.",
      detail: `Host: ${hostname}. Layanan resmi jarang mengirim tautan berbasis IP mentah ke pengguna.`,
    });
  }

  // 2. Punycode / IDN homograph check
  if (hostname.includes("xn--")) {
    indicators.push({
      id: "punycode",
      category: "domain",
      title: "Terdeteksi domain Punycode (IDN)",
      status: "danger",
      scoreDelta: 30,
      summary:
        "Domain mengandung pengodean karakter non-ASCII yang sering dipakai untuk meniru huruf asli.",
      detail: `Hostname terdeteksi: ${hostname}. Periksa setiap huruf domain sebelum membuka.`,
    });
  }

  // 3. Embedded credentials ("@" obfuscation trick)
  if (url.username || url.password) {
    indicators.push({
      id: "embedded-auth",
      category: "structure",
      title: "Terdapat kredensial atau simbol @ di URL",
      status: "danger",
      scoreDelta: 35,
      summary:
        "Trik simbol @ sering menyembunyikan alamat tujuan asli di bagian belakang URL.",
      detail: `Tujuan sebenarnya yang dibuka browser adalah ${hostname}.`,
    });
  }

  // 4. Excessively long URL
  if (url.toString().length > 120) {
    indicators.push({
      id: "long-url",
      category: "structure",
      title: "URL terlalu panjang",
      status: "warning",
      scoreDelta: 12,
      summary:
        "URL panjang kadang dipakai untuk menyembunyikan domain asli pada layar ponsel.",
      detail: `Panjang URL: ${url.toString().length} karakter.`,
    });
  }

  // 5. Subdomain depth check
  const subdomainParts = subdomain ? subdomain.split(".").filter(Boolean) : [];
  if (subdomainParts.length >= 3) {
    indicators.push({
      id: "deep-subdomain",
      category: "domain",
      title: "Subdomain berlapis berlebihan",
      status: "warning",
      scoreDelta: 20,
      summary:
        "Terdapat terlalu banyak lapisan subdomain yang bisa mengecoh pembacaan domain utama.",
      detail: `Subdomain: ${subdomain} | Domain utama: ${domain}`,
    });
  }

  // 6. Excessive hyphens in domain
  const hyphenCount = (sld.match(/-/g) || []).length;
  if (hyphenCount >= 3) {
    indicators.push({
      id: "many-hyphens",
      category: "domain",
      title: "Terlalu banyak tanda hubung pada domain",
      status: "warning",
      scoreDelta: 18,
      summary:
        "Domain dengan banyak tanda hubung sering dipakai untuk situs tiruan sekali pakai.",
      detail: `Ditemukan ${hyphenCount} tanda hubung pada "${sld}".`,
    });
  }

  // 7. Brand impersonation / typosquatting
  if (!isIpAddress) {
    const impersonation = detectBrandImpersonation(hostname, domain, sld);
    if (impersonation) {
      indicators.push({
        id: "typosquatting",
        category: "domain",
        title:
          impersonation.severity === "danger"
            ? "Indikasi kuat peniruan merek (typosquatting)"
            : "Nama merek populer di domain tidak resmi",
        status: impersonation.severity,
        scoreDelta: impersonation.severity === "danger" ? 35 : 20,
        summary: impersonation.reason,
        detail: `Domain utama terdeteksi: ${domain}. Pastikan alamat sesuai situs resmi "${impersonation.brand}".`,
      });
    } else if (OFFICIAL_EXACT_DOMAINS.has(domain)) {
      indicators.push({
        id: "known-domain",
        category: "domain",
        title: "Domain utama cocok dengan daftar resmi",
        status: "pass",
        scoreDelta: 0,
        summary: `Domain ${domain} dikenali sebagai alamat resmi layanan populer.`,
        detail: "Tetap waspada bila halaman ini dimuat ulang ke domain lain.",
      });
    }
  }

  // 8. Suspicious keywords in path/query/hostname
  const fullInspectText = `${hostname}${url.pathname}${url.search}`.toLowerCase();
  const matchedKeywords = SENSITIVE_KEYWORDS.filter((kw) =>
    fullInspectText.includes(kw)
  );
  if (matchedKeywords.length >= 2) {
    indicators.push({
      id: "sensitive-keywords",
      category: "structure",
      title: "Banyak kata kunci sensitif terdeteksi",
      status: "warning",
      scoreDelta: 20,
      summary:
        "Tautan menggabungkan beberapa kata pemicu urgensi atau permintaan kredensial.",
      detail: `Kata kunci ditemukan: ${matchedKeywords.slice(0, 6).join(", ")}.`,
    });
  } else if (matchedKeywords.length === 1 && (isIpAddress || hyphenCount >= 2 || HIGH_ABUSE_TLDS.has(tld))) {
    indicators.push({
      id: "sensitive-keywords",
      category: "structure",
      title: "Kata kunci sensitif pada domain mencurigakan",
      status: "warning",
      scoreDelta: 15,
      summary: `Kata "${matchedKeywords[0]}" muncul bersamaan dengan pola domain tidak biasa.`,
      detail: `Domain: ${domain}`,
    });
  }

  // 9. URL shortener
  if (URL_SHORTENERS.has(domain)) {
    indicators.push({
      id: "url-shortener",
      category: "redirect",
      title: "Menggunakan layanan pemendek tautan",
      status: "warning",
      scoreDelta: 15,
      summary:
        "Tautan pendek menyembunyikan alamat tujuan asli hingga redirect selesai diikuti.",
      detail: `Layanan pemendek: ${domain}. Periksa bagian Rantai Redirect untuk melihat tujuan akhir.`,
    });
  }

  // 10. High-abuse TLD
  if (tld && HIGH_ABUSE_TLDS.has(tld)) {
    indicators.push({
      id: "risky-tld",
      category: "domain",
      title: `Ekstensi domain .${tld} berisiko tinggi`,
      status: "warning",
      scoreDelta: 12,
      summary:
        "Ekstensi domain murah ini sering disalahgunakan untuk kampanye phishing sementara.",
      detail: `Ekstensi domain: .${tld}. Tidak otomatis berbahaya, namun perlu kehati-hatian ekstra.`,
    });
  }

  // 11. Non-standard port
  if (url.port && url.port !== "80" && url.port !== "443") {
    indicators.push({
      id: "custom-port",
      category: "structure",
      title: `Menggunakan port non-standar (${url.port})`,
      status: "warning",
      scoreDelta: 15,
      summary:
        "Situs publik umum berjalan pada port 80 (HTTP) atau 443 (HTTPS).",
      detail: `Port terdeteksi: ${url.port}.`,
    });
  }

  // 12. Direct download of risky mobile or desktop installers
  let decodedPathAndQuery = `${url.pathname}${url.search}`;
  try {
    decodedPathAndQuery = decodeURIComponent(decodedPathAndQuery);
  } catch {
    // Keep raw path/query when percent-encoding is malformed.
  }

  const doubleExtMatch = decodedPathAndQuery.match(DOUBLE_EXTENSION_REGEX);
  if (doubleExtMatch) {
    indicators.push({
      id: "double-extension",
      category: "structure",
      title: "Penyamaran ekstensi ganda pada file unduhan",
      status: "danger",
      scoreDelta: 30,
      summary: `File menyamar sebagai dokumen .${doubleExtMatch[1]} padahal aslinya program .${doubleExtMatch[2]}.`,
      detail: `Pola terdeteksi: ${doubleExtMatch[0]}. Teknik ini umum dipakai untuk menipu penerima agar menginstal malware.`,
    });
  }

  const mobileMatch = decodedPathAndQuery.match(MOBILE_INSTALLER_EXT_REGEX);
  const desktopMatch = decodedPathAndQuery.match(DESKTOP_EXECUTABLE_EXT_REGEX);
  if (mobileMatch) {
    indicators.push({
      id: "risky-download-apk",
      category: "structure",
      title: `Tautan mengunduh file instalasi Android (.${mobileMatch[1].toLowerCase()})`,
      status: "danger",
      scoreDelta: 45,
      summary:
        "File aplikasi di luar Play Store berisiko membawa spyware yang mencuri SMS, OTP, dan akses perbankan di ponsel.",
      detail: `Ekstensi terdeteksi: .${mobileMatch[1].toLowerCase()}. Undangan, resi kurir, atau surat tilang resmi tidak dikirim dalam format APK.`,
    });
  } else if (desktopMatch) {
    indicators.push({
      id: "risky-download-exec",
      category: "structure",
      title: `Tautan mengunduh file eksekusi atau skrip (.${desktopMatch[1].toLowerCase()})`,
      status: "danger",
      scoreDelta: 40,
      summary:
        "Membuka file program atau skrip dari tautan tidak dikenal dapat menjalankan malware di perangkat Anda.",
      detail: `Ekstensi terdeteksi: .${desktopMatch[1].toLowerCase()}.`,
    });
  }

  // Positive baseline check if structure looks clean
  const hasDomainOrStructureRisk = indicators.some(
    (item) => item.status === "warning" || item.status === "danger"
  );
  if (!hasDomainOrStructureRisk) {
    indicators.push({
      id: "clean-structure",
      category: "structure",
      title: "Struktur URL dan domain terlihat wajar",
      status: "pass",
      scoreDelta: 0,
      summary:
        "Tidak ditemukan IP langsung, punycode, subdomain berlebihan, atau pola peniruan merek.",
      detail: `Domain utama: ${domain}`,
    });
  }

  return indicators;
}

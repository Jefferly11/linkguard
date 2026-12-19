import { promises as dns } from "node:dns";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "ip6-localhost",
  "ip6-loopback",
  "metadata",
  "metadata.google.internal",
  "metadata.goog",
]);

const BLOCKED_HOST_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".home.arpa",
  ".localdomain",
];

function parseIpv4Octets(ip: string): number[] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => {
    if (!/^\d{1,3}$/.test(p)) return -1;
    return Number(p);
  });
  if (nums.some((n) => n < 0 || n > 255)) return null;
  return nums;
}

export function isBlockedIpv4(ip: string): boolean {
  const octets = parseIpv4Octets(ip);
  if (!octets) return true;
  const [a, b] = octets;

  // 0.0.0.0/8 (unspecified / "this" network)
  if (a === 0) return true;
  // 10.0.0.0/8 (private RFC1918)
  if (a === 10) return true;
  // 100.64.0.0/10 (carrier-grade NAT)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (link-local & cloud metadata)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (private RFC1918)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.168.0.0/16 (private RFC1918)
  if (a === 192 && b === 168) return true;
  // 224.0.0.0/4 (multicast) & 240.0.0.0/4 (reserved)
  if (a >= 224) return true;

  return false;
}

function extractMappedIpv4(ip: string): string | null {
  const lower = ip.toLowerCase();
  if (!lower.startsWith("::ffff:")) return null;
  const tail = lower.slice(7);
  if (net.isIPv4(tail)) return tail;
  const hexParts = tail.split(":");
  if (hexParts.length === 2) {
    const hi = Number.parseInt(hexParts[0], 16);
    const lo = Number.parseInt(hexParts[1], 16);
    if (Number.isNaN(hi) || Number.isNaN(lo)) return null;
    return `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
  }
  return null;
}

export function isBlockedIpv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().replace(/^\[|\]$/g, "");
  if (ip === "::" || ip === "::1") return true;

  const mapped = extractMappedIpv4(ip);
  if (mapped) return isBlockedIpv4(mapped);

  // fc00::/7 (unique local), fe80::/10 (link-local), ff00::/8 (multicast)
  if (
    ip.startsWith("fc") ||
    ip.startsWith("fd") ||
    ip.startsWith("fe8") ||
    ip.startsWith("fe9") ||
    ip.startsWith("fea") ||
    ip.startsWith("feb") ||
    ip.startsWith("ff")
  ) {
    return true;
  }

  return false;
}

export function isBlockedIp(rawIp: string): boolean {
  const ip = rawIp.replace(/^\[|\]$/g, "").trim();
  const version = net.isIP(ip);
  if (version === 4) return isBlockedIpv4(ip);
  if (version === 6) return isBlockedIpv6(ip);
  return true;
}

export interface SsrfCheckResult {
  allowed: boolean;
  reason?: string;
}

export function validateUrlSyntaxForSsrf(url: URL): SsrfCheckResult {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return {
      allowed: false,
      reason: "Protokol selain http dan https diblokir demi keamanan.",
    };
  }

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host) {
    return { allowed: false, reason: "Hostname kosong tidak diizinkan." };
  }

  if (
    BLOCKED_HOSTNAMES.has(host) ||
    BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  ) {
    return {
      allowed: false,
      reason:
        "Tautan mengarah ke host lokal atau jaringan internal yang diblokir.",
    };
  }

  const strippedHost = host.replace(/^\[|\]$/g, "");
  if (net.isIP(strippedHost) !== 0 && isBlockedIp(strippedHost)) {
    return {
      allowed: false,
      reason:
        "Alamat IP privat, loopback, atau link-local diblokir oleh proteksi SSRF.",
    };
  }

  return { allowed: true };
}

export async function assertSafeTargetUrl(url: URL): Promise<SsrfCheckResult> {
  const syntaxCheck = validateUrlSyntaxForSsrf(url);
  if (!syntaxCheck.allowed) return syntaxCheck;

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (net.isIP(host) !== 0) {
    return { allowed: true };
  }

  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    for (const record of records) {
      if (isBlockedIp(record.address)) {
        return {
          allowed: false,
          reason:
            "Domain mengarah ke alamat IP lokal atau jaringan privat yang diblokir.",
        };
      }
    }
  } catch {
    // Allow unreachable domains through so heuristics and redirect tracer can report them cleanly.
    return { allowed: true };
  }

  return { allowed: true };
}

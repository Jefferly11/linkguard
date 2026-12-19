import type { ReputationInfo, ScanIndicator, ScanModeStatus } from "@/types/scan";

const REPUTATION_TIMEOUT_MS = 4500;

export function getScanModeStatus(): ScanModeStatus {
  const providers: string[] = [];
  if (process.env.SAFE_BROWSING_API_KEY?.trim()) {
    providers.push("Google Safe Browsing");
  }
  if (process.env.VIRUSTOTAL_API_KEY?.trim()) {
    providers.push("VirusTotal");
  }
  return {
    mode: providers.length > 0 ? "api_active" : "heuristic",
    providers,
  };
}

async function checkGoogleSafeBrowsing(
  url: string,
  apiKey: string
): Promise<{ flagged: boolean; finding?: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REPUTATION_TIMEOUT_MS);

  try {
    const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client: {
          clientId: "linkguard-web",
          clientVersion: "1.0.0",
        },
        threatInfo: {
          threatTypes: [
            "MALWARE",
            "SOCIAL_ENGINEERING",
            "UNWANTED_SOFTWARE",
            "POTENTIALLY_HARMFUL_APPLICATION",
          ],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url }],
        },
      }),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as {
      matches?: Array<{ threatType?: string }>;
    };

    if (data.matches && data.matches.length > 0) {
      const threatTypes = data.matches
        .map((m) => m.threatType ?? "Ancaman")
        .join(", ");
      return {
        flagged: true,
        finding: `Google Safe Browsing menandai tautan ini sebagai: ${threatTypes}.`,
      };
    }

    return { flagged: false };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function checkVirusTotal(
  url: string,
  apiKey: string
): Promise<{ flagged: boolean; finding?: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REPUTATION_TIMEOUT_MS);

  try {
    const encodedId = Buffer.from(url).toString("base64url");
    const response = await fetch(
      `https://www.virustotal.com/api/v3/urls/${encodedId}`,
      {
        method: "GET",
        signal: controller.signal,
        headers: { "x-apikey": apiKey },
      }
    );

    if (!response.ok) return null;
    const data = (await response.json()) as {
      data?: {
        attributes?: {
          last_analysis_stats?: {
            malicious?: number;
            suspicious?: number;
          };
        };
      };
    };

    const stats = data.data?.attributes?.last_analysis_stats;
    const malicious = stats?.malicious ?? 0;
    const suspicious = stats?.suspicious ?? 0;

    if (malicious > 0 || suspicious > 1) {
      return {
        flagged: true,
        finding: `VirusTotal melaporkan ${malicious} deteksi berbahaya dan ${suspicious} mencurigakan.`,
      };
    }

    return { flagged: false };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface ReputationCheckResult {
  reputation: ReputationInfo;
  indicators: ScanIndicator[];
}

export async function checkReputation(url: string): Promise<ReputationCheckResult> {
  const safeBrowsingKey = process.env.SAFE_BROWSING_API_KEY?.trim() ?? "";
  const virusTotalKey = process.env.VIRUSTOTAL_API_KEY?.trim() ?? "";

  if (!safeBrowsingKey && !virusTotalKey) {
    return {
      reputation: {
        mode: "heuristic",
        checkedProviders: [],
        flagged: false,
        findings: [],
      },
      indicators: [
        {
          id: "reputation-heuristic-only",
          category: "reputation",
          title: "Mode analisis heuristik lokal",
          status: "info",
          scoreDelta: 0,
          summary:
            "API reputasi eksternal tidak dikonfigurasi, sehingga penilaian memakai aturan struktur, SSL, dan redirect lokal.",
        },
      ],
    };
  }

  const tasks: Array<Promise<{ name: string; result: { flagged: boolean; finding?: string } | null }>> = [];
  if (safeBrowsingKey) {
    tasks.push(
      checkGoogleSafeBrowsing(url, safeBrowsingKey).then((result) => ({
        name: "Google Safe Browsing",
        result,
      }))
    );
  }
  if (virusTotalKey) {
    tasks.push(
      checkVirusTotal(url, virusTotalKey).then((result) => ({
        name: "VirusTotal",
        result,
      }))
    );
  }

  const settled = await Promise.all(tasks);
  const checkedProviders: string[] = [];
  const findings: string[] = [];
  let flagged = false;

  for (const item of settled) {
    if (item.result !== null) {
      checkedProviders.push(item.name);
      if (item.result.flagged && item.result.finding) {
        flagged = true;
        findings.push(item.result.finding);
      }
    }
  }

  const indicators: ScanIndicator[] = [];
  if (flagged) {
    indicators.push({
      id: "reputation-flagged",
      category: "reputation",
      title: "Dilaporkan berbahaya oleh layanan reputasi",
      status: "danger",
      scoreDelta: 65,
      summary: findings.join(" "),
      detail: `Sumber aktif: ${checkedProviders.join(", ")}.`,
    });
  } else if (checkedProviders.length > 0) {
    indicators.push({
      id: "reputation-clean",
      category: "reputation",
      title: "Tidak ada laporan ancaman eksternal",
      status: "pass",
      scoreDelta: 0,
      summary: `Tidak ditemukan catatan phishing atau malware pada ${checkedProviders.join(" dan ")}.`,
    });
  } else {
    indicators.push({
      id: "reputation-unavailable",
      category: "reputation",
      title: "Layanan reputasi eksternal tidak merespons",
      status: "info",
      scoreDelta: 0,
      summary:
        "Pengecekan beralih otomatis ke analisis heuristik lokal.",
    });
  }

  return {
    reputation: {
      mode: "api_active",
      checkedProviders,
      flagged,
      findings,
    },
    indicators,
  };
}

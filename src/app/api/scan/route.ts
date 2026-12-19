import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { traceRedirects } from "@/lib/redirectTracer";
import { checkReputation, getScanModeStatus } from "@/lib/reputationClient";
import { calculateRiskScore, sortIndicators } from "@/lib/scoring";
import { assertSafeTargetUrl } from "@/lib/ssrfGuard";
import { checkSslCertificate } from "@/lib/sslChecker";
import { analyzeUrlHeuristics, extractUrlAnatomy } from "@/lib/urlHeuristics";
import { normalizeAndValidateUrl, scanRequestSchema } from "@/lib/validators";
import type { ScanErrorResponse, ScanIndicator, ScanResult } from "@/types/scan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonNoStore<T>(body: T, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET() {
  return jsonNoStore(getScanModeStatus());
}

function mergeIndicators(lists: ScanIndicator[][]): ScanIndicator[] {
  const byId = new Map<string, ScanIndicator>();
  for (const list of lists) {
    for (const item of list) {
      const existing = byId.get(item.id);
      if (!existing || item.scoreDelta > existing.scoreDelta) {
        byId.set(item.id, item);
      }
    }
  }
  return sortIndicators(Array.from(byId.values()));
}

export async function POST(request: Request) {
  const startedAt = Date.now();

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonNoStore<ScanErrorResponse>(
      {
        error: "Format permintaan tidak valid. Kirim JSON dengan field url.",
        code: "INVALID_URL",
      },
      400
    );
  }

  const parsedBody = scanRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    const firstIssue =
      parsedBody.error.issues[0]?.message ?? "Input URL tidak valid.";
    return jsonNoStore<ScanErrorResponse>(
      { error: firstIssue, code: "INVALID_URL" },
      400
    );
  }

  const normalized = normalizeAndValidateUrl(parsedBody.data.url);
  if (!normalized.ok) {
    return jsonNoStore<ScanErrorResponse>(
      { error: normalized.error, code: "INVALID_URL" },
      400
    );
  }

  const ssrfCheck = await assertSafeTargetUrl(normalized.parsed);
  if (!ssrfCheck.allowed) {
    return jsonNoStore<ScanErrorResponse>(
      {
        error:
          ssrfCheck.reason ??
          "Tautan diblokir oleh proteksi keamanan jaringan lokal.",
        code: "BLOCKED_SSRF",
      },
      400
    );
  }

  try {
    const inputHeuristics = analyzeUrlHeuristics(normalized.parsed);

    const [redirectResult, initialSslResult, reputationResult] =
      await Promise.all([
        traceRedirects(normalized.parsed),
        checkSslCertificate(normalized.parsed),
        checkReputation(normalized.normalizedUrl),
      ]);

    const destinationChanged =
      !redirectResult.blockedBySsrf &&
      redirectResult.finalUrl !== normalized.normalizedUrl;

    let finalHeuristics: ScanIndicator[] = [];
    let sslResult = initialSslResult;
    let finalReputation = reputationResult;

    if (destinationChanged) {
      finalHeuristics = analyzeUrlHeuristics(redirectResult.finalParsed);
      const [finalSsl, finalRep] = await Promise.all([
        checkSslCertificate(redirectResult.finalParsed),
        checkReputation(redirectResult.finalUrl),
      ]);
      sslResult = finalSsl;
      if (finalRep.reputation.flagged) {
        finalReputation = finalRep;
      }
    }

    // Drop the clean-structure baseline if the final hop introduced real heuristic warnings.
    const merged = mergeIndicators([
      inputHeuristics,
      finalHeuristics,
      sslResult.indicators,
      redirectResult.indicators,
      finalReputation.indicators,
    ]).filter((indicator, _idx, all) => {
      if (indicator.id !== "clean-structure") return true;
      return !all.some(
        (other) =>
          (other.category === "domain" || other.category === "structure") &&
          (other.status === "warning" || other.status === "danger")
      );
    });

    const assessment = calculateRiskScore(merged);
    const inspectedUrl = redirectResult.blockedBySsrf
      ? normalized.parsed
      : redirectResult.finalParsed;

    const result: ScanResult = {
      id: crypto.randomUUID(),
      inputUrl: normalized.inputUrl,
      normalizedUrl: normalized.normalizedUrl,
      finalUrl: redirectResult.finalUrl,
      hostname: inspectedUrl.hostname,
      anatomy: extractUrlAnatomy(inspectedUrl),
      score: assessment.score,
      level: assessment.level,
      label: assessment.label,
      summary: assessment.summary,
      indicators: merged,
      redirectChain: redirectResult.hops,
      redirectError: redirectResult.error,
      ssl: sslResult.ssl,
      reputation: finalReputation.reputation,
      scanDurationMs: Date.now() - startedAt,
      scannedAt: new Date().toISOString(),
    };

    return jsonNoStore<ScanResult>(result, 200);
  } catch {
    return jsonNoStore<ScanErrorResponse>(
      {
        error:
          "Terjadi gangguan internal saat menganalisis tautan. Silakan coba beberapa saat lagi.",
        code: "SERVER_ERROR",
      },
      500
    );
  }
}

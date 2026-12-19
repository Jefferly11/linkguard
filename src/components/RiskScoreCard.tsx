"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import type { RiskLevel, ScanResult } from "@/types/scan";

interface RiskScoreCardProps {
  result: ScanResult;
}

const LEVEL_STYLES: Record<
  RiskLevel,
  {
    stroke: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    panelBg: string;
  }
> = {
  safe: {
    stroke: "var(--safe-accent)",
    badgeBg: "var(--safe-bg)",
    badgeText: "var(--safe-text)",
    badgeBorder: "var(--safe-border)",
    panelBg: "var(--safe-bg)",
  },
  warning: {
    stroke: "var(--warning-accent)",
    badgeBg: "var(--warning-bg)",
    badgeText: "var(--warning-text)",
    badgeBorder: "var(--warning-border)",
    panelBg: "var(--warning-bg)",
  },
  danger: {
    stroke: "var(--danger-accent)",
    badgeBg: "var(--danger-bg)",
    badgeText: "var(--danger-text)",
    badgeBorder: "var(--danger-border)",
    panelBg: "var(--danger-bg)",
  },
};

function VerdictIcon({ level }: { level: RiskLevel }) {
  if (level === "safe") {
    return <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0" />;
  }
  if (level === "warning") {
    return <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />;
  }
  return <ShieldAlert aria-hidden="true" className="h-4 w-4 shrink-0" />;
}

export function RiskScoreCard({ result }: RiskScoreCardProps) {
  const [copied, setCopied] = useState(false);
  const styles = LEVEL_STYLES[result.level];

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.min(100, Math.max(0, result.score));
  const dashOffset = circumference - (clampedScore / 100) * circumference;

  async function handleCopySummary() {
    const lines = [
      `Hasil LinkGuard: ${result.label} (Skor Risiko ${result.score}/100)`,
      `Tautan diperiksa: ${result.normalizedUrl}`,
      `Tujuan akhir: ${result.finalUrl}`,
      `Ringkasan: ${result.summary}`,
      `Indikator utama: ${result.indicators
        .slice(0, 4)
        .map((item) => `- ${item.title}`)
        .join("\n")}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const sslLabel = !result.ssl.isHttps
    ? "HTTP (Tanpa SSL)"
    : result.ssl.valid
      ? "HTTPS Valid"
      : "SSL Bermasalah";

  return (
    <section
      aria-labelledby="risk-score-heading"
      className="flex h-full flex-col justify-between rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="risk-score-heading"
            className="text-sm font-semibold text-ink-secondary"
          >
            Skor Risiko
          </h2>
          <span
            style={{
              backgroundColor: styles.badgeBg,
              color: styles.badgeText,
              borderColor: styles.badgeBorder,
            }}
            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold"
          >
            <VerdictIcon level={result.level} />
            <span>{result.label}</span>
          </span>
        </div>

        <div className="mt-5 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="relative h-32 w-32 shrink-0">
            <svg
              viewBox="0 0 128 128"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`Skor risiko ${result.score} dari 100, status ${result.label}`}
            >
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="10"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={styles.stroke}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-bold leading-none tabular-nums text-ink">
                {result.score}
              </span>
              <span className="mt-1 font-mono text-xs text-ink-muted">
                / 100
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-base font-medium leading-relaxed text-ink">
              {result.summary}
            </p>
            <p className="text-xs text-ink-muted">
              Skala 0 (rendah) hingga 100 (tinggi), dihitung dari aturan struktur,
              SSL, redirect, dan reputasi.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-lg bg-surface-muted p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-secondary">
            <span>Anatomi Domain Tujuan</span>
            <span className="inline-flex items-center gap-1">
              {result.ssl.isHttps ? (
                <Lock aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Unlock aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              <span>{sslLabel}</span>
            </span>
          </div>
          <p className="mt-2 break-all font-mono text-[13px] leading-relaxed text-ink-secondary">
            <span
              className={
                result.anatomy.scheme === "http"
                  ? "font-semibold text-[var(--danger-text)]"
                  : "text-ink-muted"
              }
            >
              {result.anatomy.scheme}://
            </span>
            {result.anatomy.usernamePresent && (
              <span className="font-semibold text-[var(--danger-text)]">
                [kredensial]@
              </span>
            )}
            {result.anatomy.subdomain && (
              <span className="text-ink-muted">
                {result.anatomy.subdomain}.
              </span>
            )}
            <mark
              style={{
                backgroundColor: styles.panelBg,
                color: styles.badgeText,
              }}
              className="rounded px-1 py-0.5 font-semibold"
            >
              {result.anatomy.domain}
            </mark>
            {result.anatomy.port && (
              <span className="text-[var(--warning-text)]">
                :{result.anatomy.port}
              </span>
            )}
            <span className="text-ink-muted">
              {result.anatomy.path}
              {result.anatomy.queryPresent ? "?..." : ""}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
          <div className="flex gap-1">
            <dt>Durasi:</dt>
            <dd className="font-mono tabular-nums text-ink-secondary">
              {result.scanDurationMs} ms
            </dd>
          </div>
          <div className="flex gap-1">
            <dt>Mode:</dt>
            <dd className="text-ink-secondary">
              {result.reputation.mode === "api_active"
                ? "API Aktif"
                : "Heuristik Lokal"}
            </dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={handleCopySummary}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:bg-surface-muted hover:text-ink"
        >
          {copied ? (
            <>
              <Check aria-hidden="true" className="h-3.5 w-3.5 text-[var(--safe-text)]" />
              <span>Ringkasan Disalin</span>
            </>
          ) : (
            <>
              <Copy aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Salin Ringkasan</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}

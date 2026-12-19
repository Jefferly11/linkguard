"use client";

import { ArrowDown, Globe, Lock, ShieldAlert, Unlock } from "lucide-react";
import type { RedirectHop } from "@/types/scan";

interface RedirectChainProps {
  hops: RedirectHop[];
  redirectError?: string;
}

function getStatusLabel(code: number | null): { text: string; tone: string } {
  if (code === null) {
    return {
      text: "N/A",
      tone: "bg-surface-muted text-ink-secondary",
    };
  }
  if (code >= 200 && code < 300) {
    return {
      text: String(code),
      tone: "bg-[var(--safe-bg)] text-[var(--safe-text)]",
    };
  }
  if (code >= 300 && code < 400) {
    return {
      text: String(code),
      tone: "bg-[var(--warning-bg)] text-[var(--warning-text)]",
    };
  }
  return {
    text: String(code),
    tone: "bg-[var(--danger-bg)] text-[var(--danger-text)]",
  };
}

function getRoleLabel(index: number, total: number): string {
  if (total === 1) return "Asal & Tujuan Akhir";
  if (index === 0) return "Asal";
  if (index === total - 1) return "Tujuan Akhir";
  return `Perantara ${index}`;
}

export function RedirectChain({ hops, redirectError }: RedirectChainProps) {
  const originHost = hops[0]?.hostname.toLowerCase();
  const finalHost = hops[hops.length - 1]?.hostname.toLowerCase();
  const crossedDomain = Boolean(
    originHost && finalHost && originHost !== finalHost
  );

  return (
    <section
      aria-labelledby="redirect-chain-heading"
      className="flex h-full flex-col rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="redirect-chain-heading"
            className="text-sm font-semibold text-ink-secondary"
          >
            Rantai Redirect
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Maksimal 5 lompatan dengan batas waktu 5 detik per pemeriksaan.
          </p>
        </div>

        <span className="rounded-md bg-surface-muted px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-ink-secondary">
          {hops.length} langkah
        </span>
      </div>

      {crossedDomain && (
        <div
          role="note"
          className="mt-4 flex items-start gap-2 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3 py-2.5 text-xs font-medium text-[var(--warning-text)]"
        >
          <Globe aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Domain berubah dari <strong className="font-mono">{originHost}</strong>{" "}
            ke <strong className="font-mono">{finalHost}</strong>.
          </span>
        </div>
      )}

      {hops.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-lg bg-surface-muted p-6 text-center">
          <p className="text-sm font-medium text-ink">
            Tidak ada data lompatan redirect
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {redirectError ??
              "Server tidak mengembalikan jejak pengalihan untuk tautan ini."}
          </p>
        </div>
      ) : (
        <ol className="mt-5 flex-1 space-y-2">
          {hops.map((hop, index) => {
            const statusMeta = getStatusLabel(hop.statusCode);
            const isLast = index === hops.length - 1;
            const isBlocked = hop.note?.toLowerCase().includes("ssrf");

            return (
              <li key={`${hop.step}-${hop.url}`} className="relative">
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center pt-1">
                    <span
                      aria-hidden="true"
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums ${
                        isBlocked
                          ? "bg-[var(--danger-bg)] text-[var(--danger-text)]"
                          : isLast
                            ? "bg-accent text-white"
                            : "bg-surface-muted text-ink-secondary"
                      }`}
                    >
                      {hop.step}
                    </span>
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="my-1.5 flex h-5 items-center justify-center text-ink-muted"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 pb-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-xs font-semibold text-ink">
                        {getRoleLabel(index, hops.length)}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${statusMeta.tone}`}
                      >
                        {statusMeta.text}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                        {hop.protocol === "https" ? (
                          <Lock aria-hidden="true" className="h-3 w-3" />
                        ) : (
                          <Unlock
                            aria-hidden="true"
                            className="h-3 w-3 text-[var(--danger-text)]"
                          />
                        )}
                        <span className="uppercase">{hop.protocol}</span>
                      </span>
                      {hop.latencyMs > 0 && (
                        <span className="font-mono text-xs tabular-nums text-ink-muted">
                          {hop.latencyMs} ms
                        </span>
                      )}
                    </div>

                    <p className="mt-1 break-all font-mono text-xs leading-relaxed text-ink-secondary sm:text-[13px]">
                      {hop.url}
                    </p>

                    {hop.note && (
                      <p className="mt-1 text-xs text-ink-muted">{hop.note}</p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {redirectError && (
        <div
          role="note"
          className="mt-4 flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2.5 text-xs font-medium text-[var(--danger-text)]"
        >
          <ShieldAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{redirectError}</span>
        </div>
      )}
    </section>
  );
}

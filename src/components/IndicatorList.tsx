"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  ShieldAlert,
} from "lucide-react";
import type { IndicatorStatus, ScanIndicator } from "@/types/scan";

type FilterValue = "all" | IndicatorStatus;

interface IndicatorListProps {
  indicators: ScanIndicator[];
}

const STATUS_META: Record<
  IndicatorStatus,
  { label: string; bg: string; text: string }
> = {
  danger: {
    label: "Bahaya",
    bg: "var(--danger-bg)",
    text: "var(--danger-text)",
  },
  warning: {
    label: "Peringatan",
    bg: "var(--warning-bg)",
    text: "var(--warning-text)",
  },
  info: {
    label: "Catatan",
    bg: "var(--accent-soft)",
    text: "var(--accent)",
  },
  pass: {
    label: "Aman",
    bg: "var(--safe-bg)",
    text: "var(--safe-text)",
  },
};

const CATEGORY_LABEL: Record<ScanIndicator["category"], string> = {
  structure: "Struktur URL",
  domain: "Domain",
  transport: "SSL / Protokol",
  redirect: "Redirect",
  reputation: "Reputasi",
};

function IndicatorIcon({ status }: { status: IndicatorStatus }) {
  if (status === "danger") {
    return (
      <ShieldAlert
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-[var(--danger-text)]"
      />
    );
  }
  if (status === "warning") {
    return (
      <AlertTriangle
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-[var(--warning-text)]"
      />
    );
  }
  if (status === "pass") {
    return (
      <CheckCircle2
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-[var(--safe-text)]"
      />
    );
  }
  return (
    <Info aria-hidden="true" className="h-5 w-5 shrink-0 text-accent" />
  );
}

export function IndicatorList({ indicators }: IndicatorListProps) {
  const [filter, setFilter] = useState<FilterValue>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const counts = {
    all: indicators.length,
    danger: indicators.filter((i) => i.status === "danger").length,
    warning: indicators.filter((i) => i.status === "warning").length,
    pass: indicators.filter((i) => i.status === "pass").length,
    info: indicators.filter((i) => i.status === "info").length,
  };

  const filterOptions: Array<{ value: FilterValue; label: string }> = [
    { value: "all", label: "Semua" },
    { value: "danger", label: "Bahaya" },
    { value: "warning", label: "Peringatan" },
    { value: "pass", label: "Aman" },
    { value: "info", label: "Catatan" },
  ];

  const visibleIndicators =
    filter === "all"
      ? indicators
      : indicators.filter((item) => item.status === filter);

  return (
    <section
      aria-labelledby="indicators-heading"
      className="rounded-xl border border-border-subtle bg-surface"
    >
      <div className="flex flex-col gap-3 border-b border-border-subtle px-5 py-4 lg:flex-row lg:items-center lg:justify-between sm:px-6">
        <div className="min-w-0">
          <h2 id="indicators-heading" className="text-base font-semibold text-ink">
            Temuan Indikator Teknis
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
            Alasan di balik skor risiko berdasarkan pemeriksaan struktur, SSL,
            redirect, dan reputasi.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter indikator"
          className="flex flex-wrap gap-1.5 lg:shrink-0 lg:flex-nowrap"
        >
          {filterOptions.map((option) => {
            const count = counts[option.value];
            if (option.value !== "all" && count === 0) return null;
            const active = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors sm:min-h-[38px] ${
                  active
                    ? "border-accent bg-accent text-white"
                    : "border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:bg-surface-muted hover:text-ink"
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`font-mono tabular-nums ${
                    active ? "text-white/90" : "text-ink-muted"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visibleIndicators.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-ink">
            Tidak ada indikator pada filter ini.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-lg border border-border-strong px-4 text-sm font-medium text-ink hover:bg-surface-muted"
          >
            Tampilkan Semua Indikator
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-border-subtle">
          {visibleIndicators.map((item) => {
            const meta = STATUS_META[item.status];
            const hasDetail = Boolean(item.detail);
            const isExpanded = expandedId === item.id;

            return (
              <li key={item.id} className="px-5 py-4 sm:px-6">
                <div className="flex items-start gap-3">
                  <div className="pt-0.5">
                    <IndicatorIcon status={item.status} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold leading-snug text-ink sm:text-[15px]">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {CATEGORY_LABEL[item.category]}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
                        <span
                          style={{ backgroundColor: meta.bg, color: meta.text }}
                          className="rounded px-2 py-0.5 text-xs font-semibold"
                        >
                          {meta.label}
                        </span>
                        <span className="min-w-[40px] text-right font-mono text-xs font-medium tabular-nums text-ink-secondary">
                          {item.scoreDelta > 0 ? `+${item.scoreDelta}` : "0"}
                        </span>
                      </div>
                    </div>

                    <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                      {item.summary}
                    </p>

                    {hasDetail && (
                      <div className="mt-2">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedId(isExpanded ? null : item.id)
                          }
                          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-accent hover:underline"
                        >
                          <span>
                            {isExpanded
                              ? "Sembunyikan detail"
                              : "Lihat detail teknis"}
                          </span>
                          <ChevronDown
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 transition-transform duration-150 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {isExpanded && (
                          <p className="mt-1.5 break-words rounded-lg bg-surface-muted px-3 py-2.5 font-mono text-xs leading-relaxed text-ink-secondary">
                            {item.detail}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

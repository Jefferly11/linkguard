"use client";

import { useState } from "react";
import { Clock, Trash2, X } from "lucide-react";
import type { HistoryItem, RiskLevel } from "@/types/scan";

interface RecentHistoryProps {
  items: HistoryItem[];
  activeId?: string;
  onSelect: (item: HistoryItem) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

const BADGE_STYLES: Record<RiskLevel, { bg: string; text: string }> = {
  safe: { bg: "var(--safe-bg)", text: "var(--safe-text)" },
  warning: { bg: "var(--warning-bg)", text: "var(--warning-text)" },
  danger: { bg: "var(--danger-bg)", text: "var(--danger-text)" },
};

function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function RecentHistory({
  items,
  activeId,
  onSelect,
  onRemove,
  onClearAll,
}: RecentHistoryProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <section
      aria-labelledby="history-heading"
      className="rounded-xl border border-border-subtle bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
        <div className="flex items-start gap-2.5">
          <Clock
            aria-hidden="true"
            className="mt-1 h-4 w-4 shrink-0 text-ink-muted"
          />
          <div>
            <h2 id="history-heading" className="text-base font-semibold text-ink">
              Riwayat Pengecekan Lokal
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Menyimpan 10 pemeriksaan terakhir di perangkat ini tanpa akun.
            </p>
          </div>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmClear ? (
              <>
                <span className="text-xs font-medium text-ink-secondary">
                  Hapus semua riwayat?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="inline-flex min-h-[40px] items-center rounded-lg bg-[var(--danger-accent)] px-3 text-xs font-semibold text-white hover:opacity-90"
                >
                  Ya, Hapus
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-border-strong px-3 text-xs font-medium text-ink-secondary hover:bg-surface-muted"
                >
                  Batal
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-subtle px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Hapus Semua</span>
              </button>
            )}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-ink">
            Belum ada riwayat pemeriksaan.
          </p>
          <p className="mt-1 text-xs text-ink-muted sm:text-sm">
            Tempel tautan di atas atau pilih salah satu contoh cepat untuk mulai
            menyimpan riwayat lokal di browser Anda.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border-subtle">
          {items.map((item) => {
            const badge = BADGE_STYLES[item.level];
            const isActive = activeId === item.id;

            return (
              <li
                key={item.id}
                className={`flex items-center gap-2 px-4 py-2 transition-colors sm:px-6 ${
                  isActive ? "bg-accent-soft" : "hover:bg-surface-muted"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className="flex min-h-[52px] min-w-0 flex-1 flex-col gap-1.5 py-2 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs font-semibold text-ink sm:text-sm">
                      {item.hostname}
                    </p>
                    <p className="truncate font-mono text-xs text-ink-muted">
                      {item.inputUrl}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:gap-3">
                    <span className="text-xs text-ink-muted">
                      {formatRelativeTime(item.scannedAt)}
                    </span>
                    <span className="min-w-[46px] text-right font-mono text-xs font-semibold tabular-nums text-ink">
                      {item.score}/100
                    </span>
                    <span
                      style={{ backgroundColor: badge.bg, color: badge.text }}
                      className="inline-flex min-w-[76px] justify-center rounded px-2 py-0.5 text-xs font-semibold"
                    >
                      {item.label}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Hapus riwayat ${item.hostname}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

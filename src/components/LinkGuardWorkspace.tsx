"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Moon,
  RotateCcw,
  Shield,
  Sun,
} from "lucide-react";
import { IndicatorList } from "@/components/IndicatorList";
import { RecentHistory } from "@/components/RecentHistory";
import { RedirectChain } from "@/components/RedirectChain";
import { RiskScoreCard } from "@/components/RiskScoreCard";
import { ScanForm } from "@/components/ScanForm";
import type {
  HistoryItem,
  ScanErrorResponse,
  ScanModeStatus,
  ScanResult,
} from "@/types/scan";

const HISTORY_STORAGE_KEY = "linkguard_recent_history_v1";
const THEME_STORAGE_KEY = "linkguard_theme_v1";
const MAX_HISTORY_ITEMS = 10;

function readStoredHistory(): HistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is HistoryItem => {
        if (!entry || typeof entry !== "object") return false;
        const record = entry as Partial<HistoryItem>;
        return (
          typeof record.id === "string" &&
          typeof record.inputUrl === "string" &&
          typeof record.hostname === "string" &&
          typeof record.score === "number" &&
          Boolean(record.result)
        );
      })
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function writeStoredHistory(items: HistoryItem[]) {
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function validateClientUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return "Masukkan tautan terlebih dahulu.";
  }
  if (trimmed.length > 2048) {
    return "Panjang URL maksimal 2048 karakter.";
  }
  if (/\s/.test(trimmed)) {
    return "Format tautan tidak valid karena mengandung spasi.";
  }
  return null;
}

export function LinkGuardWorkspace() {
  const [urlInput, setUrlInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<{
    message: string;
    code?: ScanErrorResponse["code"];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentResult, setCurrentResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [modeStatus, setModeStatus] = useState<ScanModeStatus>({
    mode: "heuristic",
    providers: [],
  });
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let savedTheme: "light" | "dark" = "light";
    try {
      if (window.localStorage.getItem(THEME_STORAGE_KEY) === "dark") {
        savedTheme = "dark";
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    } catch {
      // Default to light theme when storage is unavailable.
    }

    const hydrateTimer = window.setTimeout(() => {
      setHistory(readStoredHistory());
      setTheme(savedTheme);
    }, 0);

    let cancelled = false;
    fetch("/api/scan", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ScanModeStatus | null) => {
        if (
          !cancelled &&
          data &&
          (data.mode === "api_active" || data.mode === "heuristic")
        ) {
          setModeStatus(data);
        }
      })
      .catch(() => {
        // Keep default heuristic indicator if status endpoint cannot be reached.
      });

    return () => {
      cancelled = true;
      window.clearTimeout(hydrateTimer);
    };
  }, []);

  function handleToggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    if (next === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors.
    }
  }

  function saveToHistory(result: ScanResult) {
    const entry: HistoryItem = {
      id: result.id,
      inputUrl: result.inputUrl,
      finalUrl: result.finalUrl,
      hostname: result.hostname,
      score: result.score,
      level: result.level,
      label: result.label,
      scannedAt: result.scannedAt,
      result,
    };

    setHistory((prev) => {
      const deduped = prev.filter(
        (item) => item.inputUrl !== entry.inputUrl
      );
      const updated = [entry, ...deduped].slice(0, MAX_HISTORY_ITEMS);
      writeStoredHistory(updated);
      return updated;
    });
  }

  async function runScan(urlOverride?: string) {
    const target = (urlOverride ?? urlInput).trim();
    const clientError = validateClientUrl(target);
    if (clientError) {
      setValidationError(clientError);
      setScanError(null);
      return;
    }

    setValidationError(null);
    setScanError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      });

      const payload = (await response.json()) as ScanResult | ScanErrorResponse;

      if (!response.ok) {
        const errPayload = payload as ScanErrorResponse;
        setCurrentResult(null);
        setScanError({
          message:
            errPayload.error ??
            "Tautan tidak dapat diperiksa. Periksa kembali formatnya.",
          code: errPayload.code,
        });
        return;
      }

      const result = payload as ScanResult;
      setCurrentResult(result);
      saveToHistory(result);

      window.requestAnimationFrame(() => {
        resultSectionRef.current?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
          block: "start",
        });
      });
    } catch {
      setCurrentResult(null);
      setScanError({
        message:
          "Koneksi ke server analisis terputus. Pastikan server berjalan lalu coba lagi.",
        code: "SERVER_ERROR",
      });
    } finally {
      setIsLoading(false);
    }
  }

  function handleSelectHistory(item: HistoryItem) {
    setUrlInput(item.inputUrl);
    setValidationError(null);
    setScanError(null);
    setCurrentResult(item.result);
    window.requestAnimationFrame(() => {
      resultSectionRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });
    });
  }

  function handleRemoveHistory(id: string) {
    setHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      writeStoredHistory(updated);
      return updated;
    });
    if (currentResult?.id === id) {
      setCurrentResult(null);
    }
  }

  function handleClearHistory() {
    setHistory([]);
    writeStoredHistory([]);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#main-content"
            className="inline-flex min-h-[44px] items-center gap-2 text-lg font-bold tracking-tight text-ink"
          >
            <Shield aria-hidden="true" className="h-5 w-5 text-accent" />
            <span>LinkGuard</span>
          </a>

          <div className="flex items-center gap-2 sm:gap-3">
            <span
              title={
                modeStatus.mode === "api_active"
                  ? `Penyedia aktif: ${modeStatus.providers.join(", ")}`
                  : "Berjalan dengan aturan heuristik lokal tanpa API key eksternal"
              }
              className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${
                modeStatus.mode === "api_active"
                  ? "border-[var(--safe-border)] bg-[var(--safe-bg)] text-[var(--safe-text)]"
                  : "border-border-subtle bg-surface-muted text-ink-secondary"
              }`}
            >
              {modeStatus.mode === "api_active" ? "API Aktif" : "Mode Heuristik"}
            </span>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={
                theme === "light"
                  ? "Aktifkan mode gelap"
                  : "Aktifkan mode terang"
              }
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary transition-colors hover:border-border-strong hover:bg-surface-muted hover:text-ink"
            >
              {theme === "light" ? (
                <Moon aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Sun aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8"
      >
        <section aria-labelledby="hero-title" className="mx-auto max-w-3xl">
          <h1
            id="hero-title"
            className="text-balance text-[clamp(1.75rem,3.5vw,2.5rem)] font-bold leading-tight tracking-tight text-ink"
          >
            Periksa keamanan tautan sebelum Anda mengklik.
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-secondary">
            Tempel tautan dari pesan, email, atau media sosial untuk melihat
            indikasi peniruan domain, status sertifikat SSL, dan tujuan akhir
            redirect secara aman.
          </p>

          <div className="mt-7">
            <ScanForm
              value={urlInput}
              onChange={(val) => {
                setUrlInput(val);
                if (validationError) setValidationError(null);
              }}
              onSubmit={runScan}
              isLoading={isLoading}
              validationError={validationError}
            />
          </div>
        </section>

        <div
          ref={resultSectionRef}
          aria-live="polite"
          className="mt-10 scroll-mt-6 space-y-6 sm:mt-12"
        >
          {isLoading && (
            <section
              aria-label="Sedang memeriksa tautan"
              className="rounded-xl border border-border-subtle bg-surface p-6 sm:p-8"
            >
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="h-5 w-5 animate-spin rounded-full border-2 border-border-strong border-t-accent"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Menganalisis struktur URL, SSL, dan rantai redirect...
                  </p>
                  <p className="text-xs text-ink-muted">
                    Pemeriksaan server dibatasi maksimal 5 detik.
                  </p>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="h-44 rounded-lg bg-surface-muted lg:col-span-5" />
                <div className="h-44 rounded-lg bg-surface-muted lg:col-span-7" />
              </div>
            </section>
          )}

          {!isLoading && scanError && (
            <section
              role="alert"
              className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-5 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger-text)]"
                  />
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--danger-text)] sm:text-base">
                      {scanError.code === "BLOCKED_SSRF"
                        ? "Tautan diblokir demi keamanan server"
                        : "Pemeriksaan tidak dapat dilanjutkan"}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-ink">
                      {scanError.message}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => runScan()}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--danger-border)] bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
                >
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                  <span>Coba Lagi</span>
                </button>
              </div>
            </section>
          )}

          {!isLoading && !scanError && currentResult && (
            <div className="animate-result-in space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <RiskScoreCard result={currentResult} />
                </div>
                <div className="lg:col-span-7">
                  <RedirectChain
                    hops={currentResult.redirectChain}
                    redirectError={currentResult.redirectError}
                  />
                </div>
              </div>

              <IndicatorList indicators={currentResult.indicators} />
            </div>
          )}

          {!isLoading && !scanError && !currentResult && (
            <section className="rounded-xl border border-dashed border-border-strong bg-surface/60 px-6 py-9 text-center">
              <h2 className="text-sm font-semibold text-ink sm:text-base">
                Siap memeriksa tautan pertama Anda
              </h2>
              <p className="mx-auto mt-1.5 max-w-xl text-sm text-ink-secondary">
                Hasil analisis menampilkan skor risiko 0 hingga 100, anatomi
                domain asli, rantai pengalihan, dan rincian indikator teknis.
              </p>
            </section>
          )}
        </div>

        <div className="mt-10 sm:mt-12">
          <RecentHistory
            items={history}
            activeId={currentResult?.id}
            onSelect={handleSelectHistory}
            onRemove={handleRemoveHistory}
            onClearAll={handleClearHistory}
          />
        </div>
      </main>

      <footer className="border-t border-border-subtle bg-surface">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            LinkGuard membantu deteksi dini tautan mencurigakan. Skor rendah
            bukan jaminan mutlak bebas risiko.
          </p>
          <p className="shrink-0">
            Riwayat tersimpan lokal di browser Anda.
          </p>
        </div>
      </footer>
    </div>
  );
}

"use client";

import { useId, type FormEvent } from "react";
import { Loader2, Search, X } from "lucide-react";

export interface SampleLink {
  label: string;
  url: string;
  hint: string;
}

export const SAMPLE_LINKS: SampleLink[] = [
  {
    label: "Tautan Aman",
    url: "https://example.com",
    hint: "HTTPS standar dengan domain bersih",
  },
  {
    label: "Tautan Redirect",
    url: "http://github.com",
    hint: "Contoh pengalihan HTTP ke HTTPS",
  },
  {
    label: "Pola Mencurigakan",
    url: "http://198.51.100.10/login-bank",
    hint: "Simulasi IP langsung dan kata sensitif",
  },
];

interface ScanFormProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (urlOverride?: string) => void;
  isLoading: boolean;
  validationError: string | null;
}

export function ScanForm({
  value,
  onChange,
  onSubmit,
  isLoading,
  validationError,
}: ScanFormProps) {
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isLoading) {
      onSubmit();
    }
  }

  function handleSampleClick(sampleUrl: string) {
    onChange(sampleUrl);
    if (!isLoading) {
      onSubmit(sampleUrl);
    }
  }

  return (
    <div className="w-full">
      <form onSubmit={handleFormSubmit} noValidate className="space-y-3">
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-ink-secondary"
        >
          Masukkan tautan yang ingin diperiksa
        </label>

        <div className="flex flex-col gap-3 rounded-xl border border-border-strong bg-surface p-2 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] transition-colors focus-within:border-accent sm:flex-row sm:items-center dark:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.55)]">
          <div className="relative flex min-w-0 flex-1 items-center">
            <Search
              aria-hidden="true"
              className="pointer-events-none ml-3 h-5 w-5 shrink-0 text-ink-muted"
            />
            <input
              id={inputId}
              name="url"
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder="Tempel tautan di sini, misalnya example.com"
              aria-invalid={Boolean(validationError)}
              aria-describedby={validationError ? `${errorId} ${hintId}` : hintId}
              className="min-h-[48px] w-full min-w-0 bg-transparent px-3 py-2 font-mono text-sm text-ink placeholder:font-sans placeholder:text-ink-muted focus:outline-none sm:text-[15px]"
            />
            {value.length > 0 && !isLoading && (
              <button
                type="button"
                onClick={() => onChange("")}
                aria-label="Hapus tautan"
                className="mr-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink active:bg-border-subtle"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-white transition-colors hover:bg-accent-hover active:opacity-90 disabled:opacity-70 sm:w-auto sm:text-[15px]"
          >
            {isLoading ? (
              <>
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                <span>Memeriksa...</span>
              </>
            ) : (
              <span>Periksa Tautan</span>
            )}
          </button>
        </div>

        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
          {validationError ? (
            <p
              id={errorId}
              role="alert"
              className="text-sm font-medium text-[var(--danger-text)]"
            >
              {validationError}
            </p>
          ) : (
            <p id={hintId} className="text-xs text-ink-muted sm:text-sm">
              Skema https:// ditambahkan otomatis jika Anda hanya menempelkan nama
              domain.
            </p>
          )}
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-ink-muted">
          Contoh cepat:
        </span>
        {SAMPLE_LINKS.map((sample) => (
          <button
            key={sample.url}
            type="button"
            disabled={isLoading}
            onClick={() => handleSampleClick(sample.url)}
            title={sample.hint}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-border-subtle bg-surface px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:bg-surface-muted hover:text-ink active:bg-border-subtle disabled:opacity-60 sm:text-sm"
          >
            {sample.label}
          </button>
        ))}
      </div>
    </div>
  );
}

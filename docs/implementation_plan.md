# Implementation Plan & Arsitektur — LinkGuard

## Tech Stack
- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS + Lucide Icons
- **Validasi:** Zod
- **Backend/API:** Next.js Route Handlers (`/api/scan`)
- **Penyimpanan Lokal:** `localStorage` (tanpa database dulu agar demo instan)
- **Testing:** Vitest (unit test modul heuristik & validasi)

## Alur Data
1. Pengguna memasukkan URL di UI (`/`).
2. Frontend memvalidasi format dasar lalu mengirim `POST /api/scan`.
3. Server memvalidasi ulang input memakai Zod dan menerapkan proteksi SSRF (memblokir IP privat/localhost/link-local).
4. Server menjalankan modul analisis secara paralel:
   - `urlHeuristics.ts` (struktur URL, punycode, typosquatting)
   - `redirectTracer.ts` (HEAD/GET terbatas dengan timeout & batas hop)
   - `sslChecker.ts` (status HTTPS & info sertifikat dasar)
   - `reputationClient.ts` (opsional, dipanggil jika env key terisi)
5. Server menghitung skor risiko gabungan dan mengembalikan JSON terstruktur.
6. Frontend menampilkan skor, badge status, daftar indikator, dan menyimpan ringkasan ke `localStorage`.

## Struktur Folder
```text
linkguard/
├── docs/
│   ├── prd.md
│   ├── implementation_plan.md
│   ├── design-system.md
│   ├── master-prompt.md
│   ├── task_today.md
│   ├── bugs.md
│   └── testing.md
├── src/
│   ├── app/
│   │   ├── api/scan/route.ts
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ScanForm.tsx
│   │   ├── RiskScoreCard.tsx
│   │   ├── IndicatorList.tsx
│   │   ├── RedirectChain.tsx
│   │   └── RecentHistory.tsx
│   ├── lib/
│   │   ├── validators.ts
│   │   ├── ssrfGuard.ts
│   │   ├── urlHeuristics.ts
│   │   ├── redirectTracer.ts
│   │   ├── sslChecker.ts
│   │   ├── reputationClient.ts
│   │   └── scoring.ts
│   └── types/
│       └── scan.ts
├── AGENTS.md
├── .env.example
└── .gitignore
```

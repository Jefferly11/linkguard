# Master Prompt & Checklist Verifikasi — LinkGuard

## Master Prompt (Salin untuk Memulai di Agentic IDE)
> Saya sedang membangun **LinkGuard**, aplikasi web detektor tautan phishing dan penipuan berbasis Next.js (App Router), TypeScript, Tailwind CSS, dan Zod. Sebelum menulis kode, baca seluruh file panduan di folder proyek: `docs/prd.md`, `docs/implementation_plan.md`, `docs/design-system.md`, dan patuhi semua aturan di `AGENTS.md`.
>
> Tugas tahap pertama: siapkan struktur folder sesuai `implementation_plan.md`, buat tipe data `src/types/scan.ts`, `src/lib/validators.ts`, `src/lib/ssrfGuard.ts` (blokir IP privat/localhost/non-HTTP), dan `src/lib/urlHeuristics.ts`. Jangan tambahkan dependensi baru di luar stack tanpa izin, dan jangan membuat fitur di luar scope MVP. Setelah selesai, jelaskan file apa saja yang dibuat dan cara menjalankannya.

## Checklist Verifikasi Cepat
- [ ] Aplikasi berjalan lancar di lokal tanpa error console maupun warning TypeScript.
- [ ] Input `https://example.com` menghasilkan JSON valid dan tampilan kartu skor rapi.
- [ ] Input `http://localhost:3000`, `http://127.0.0.1`, dan `javascript:alert(1)` berhasil diblokir server.
- [ ] Tidak ada API key yang ikut terkirim ke bundle browser atau tercatat di Git.
- [ ] Tampilan form, kartu skor, dan rantai *redirect* tetap rapi di layar mobile (~375px) maupun desktop.
- [ ] Mode tanpa API key eksternal tetap berfungsi penuh dengan analisis heuristik lokal.

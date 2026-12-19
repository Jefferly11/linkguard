# LinkGuard

LinkGuard adalah aplikasi web deteksi dini tautan phishing dan penipuan berbasis **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, dan **Zod**. Pengguna menempelkan satu URL mencurigakan, lalu server menganalisis struktur domain, rantai redirect, sertifikat SSL/TLS, header unduhan berisiko, dan reputasi opsional untuk menampilkan skor risiko 0 hingga 100 beserta alasan teknisnya.

## Fitur Utama

- **Input & validasi URL:** Form tunggal dengan penambahan skema `https://` otomatis bila kurang, penolakan skema berbahaya (`javascript:`, `data:`, `file:`, dll.), dan validasi ulang di server memakai Zod.
- **Proteksi SSRF:** `src/lib/ssrfGuard.ts` memblokir `localhost`, hostname internal (`.local`, `.internal`), alamat IPv4/IPv6 privat, loopback, link-local, dan metadata cloud pada URL awal maupun setiap lompatan redirect.
- **Analisis heuristik lokal:** Deteksi alamat IP langsung, *punycode* (`xn--`), trik kredensial `@`, subdomain berlapis, tanda hubung berlebih, *typosquatting* merek populer Indonesia & global, kata kunci sensitif, *URL shortener*, ekstensi file berbahaya (`.apk`, `.xapk`, `.exe`, `.msi`, `.scr`, dll.), dan penyamaran ekstensi ganda (`.pdf.apk`, `.pdf.scr`).
- **Pelacakan redirect & SSL:** Maksimal 5 lompatan dan batas waktu 5 detik, memeriksa header `Content-Type` / `Content-Disposition` tanpa menyimpan atau menjalankan file, serta memeriksa masa berlaku sertifikat SSL/TLS.
- **Reputasi eksternal opsional:** Mendukung `SAFE_BROWSING_API_KEY` (Google Safe Browsing) dan `VIRUSTOTAL_API_KEY` (VirusTotal) lewat environment variable server. Jika kosong, aplikasi tetap berjalan penuh dalam **Mode Heuristik**.
- **Riwayat lokal & tema:** Menyimpan 10 pengecekan terakhir di `localStorage` tanpa akun, dilengkapi toggle mode terang dan gelap.

## Tech Stack

- Next.js 16 (App Router) + React 19 + TypeScript (strict mode)
- Tailwind CSS v4 + Lucide Icons
- Zod (validasi input server)
- Vitest (unit test modul inti)

## Menjalankan Secara Lokal

```bash
npm install
cp .env.example .env.local
npm run dev
```

Buka `http://localhost:3000`. Variabel di `.env.local` bersifat opsional; biarkan kosong jika hanya memakai mode heuristik lokal.

## Perintah Pengujian

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Catatan Deployment

LinkGuard memiliki Route Handler server-side di `/api/scan` untuk validasi SSRF, pelacakan redirect, dan pengecekan TLS. Karena itu aplikasi ini **tidak dapat dijalankan di GitHub Pages** (yang hanya mendukung situs statis). Untuk hosting online, gunakan platform yang mendukung Next.js server runtime seperti Vercel, Netlify, atau server Node.js.

## Catatan Keamanan & Batasan

- Skor risiko **Aman** adalah indikasi awal dari analisis teknis saat ini, bukan jaminan mutlak bahwa tautan bebas penipuan.
- Jangan pernah menaruh API key di kode frontend atau mengirim file `.env.local` ke Git.
- Bila dideploy untuk publik luas, pertimbangkan menambahkan *rate limiting* pada endpoint `/api/scan`.

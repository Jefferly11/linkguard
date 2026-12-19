# Aturan Kerja Agen (AGENTS.md)

## Konvensi Kode & Penamaan
- Gunakan TypeScript strict mode; hindari tipe `any`.
- Nama komponen React menggunakan `PascalCase.tsx`.
- Nama file utilitas/logika di `src/lib/` menggunakan `camelCase.ts`.
- Semua respons API wajib mengikuti interface `ScanResult` di `src/types/scan.ts`.
- Gunakan Tailwind CSS untuk styling; hindari file CSS terpisah kecuali konfigurasi global.

## Batasan Keamanan Wajib
- **Jangan pernah** mengambil URL mentah dari user di server tanpa melewati `ssrfGuard.ts` (blokir `localhost`, `127.0.0.1`, `10.x.x.x`, `192.168.x.x`, `169.254.x.x`, dan protokol selain `http:`/`https:`).
- **Jangan pernah** meletakkan API key atau rahasia langsung di kode sumber atau file yang terekspos ke klien.
- Batasi timeout request eksternal maksimal 5 detik dan redirect maksimal 5 lompatan.

## Larangan & Gaya Respons Agen
- Jangan menambah dependensi baru tanpa menjelaskan alasannya lebih dulu.
- Jangan mengubah file di `docs/prd.md` atau `src/lib/ssrfGuard.ts` kecuali diminta eksplisit.
- Setiap perubahan harus langsung berfokus pada file yang relevan—jangan merombak komponen yang sudah berjalan normal.
- Selalu jalankan pengecekan tipe/test setelah selesai mengedit logika inti.

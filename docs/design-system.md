# Aset Desain & Referensi Visual — LinkGuard

## Tata Letak Layar Utama (Single-Page Workspace)
- **Header Minimalis:** Logo teks **LinkGuard** di kiri, badge status kecil (*Mode Heuristik* / *API Aktif*) di kanan, dan tautan repositori GitHub.
- **Hero Input Section (Fokus Utama):** Judul tegas satu baris, deskripsi satu kalimat, kotak input URL besar dengan tombol **Periksa Tautan** di sampingnya, plus 3 tombol contoh cepat (*Tautan Aman*, *Tautan Redirect*, *Pola Mencurigakan*).
- **Panel Hasil (Muncul setelah scan):**
  - **Baris Atas (2 kolom di desktop, tumpuk di mobile):** Kiri menampilkan skor risiko besar (0–100) + label warna + ringkasan satu kalimat; Kanan menampilkan visualisasi alur **Rantai Redirect**.
  - **Baris Tengah:** Daftar indikator teknis dalam bentuk kartu ringkas (ikon status, nama cek, penjelasan singkat).
- **Bagian Bawah:** Daftar ringkas **Riwayat Pengecekan Lokal** (maksimal 10 item) dengan tombol hapus semua.

## Palet Warna
- Latar utama: `#F7F8FA` (mode gelap opsional: `#0F172A`)
- Permukaan kartu: `#FFFFFF` dengan border tipis `#E2E8F0`
- Teks utama: `#0F172A` | Teks sekunder: `#475569`
- Aksen aksi: `#1D4ED8`
- Status **Aman**: `#059669` | latar lembut `#ECFDF5`
- Status **Waspada**: `#D97706` | latar lembut `#FFFBEB`
- Status **Berbahaya**: `#DC2626` | latar lembut `#FEF2F2`

## Tipografi
- UI & teks: `Plus Jakarta Sans` atau `Inter`
- URL, skor angka, & data teknis: `JetBrains Mono` (memudahkan membedakan karakter mirip seperti `l`, `1`, `I`, `0`, `O`)

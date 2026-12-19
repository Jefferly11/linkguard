# Product Requirements Document (PRD) — LinkGuard

## Ringkasan Produk
LinkGuard adalah aplikasi web deteksi dini tautan phishing dan penipuan. Pengguna menempelkan satu URL mencurigakan, lalu sistem menganalisis struktur domain, rantai redirect, sertifikat SSL, serta sinyal reputasi dasar untuk menampilkan skor risiko dan alasan teknisnya secara mudah dibaca.

## Masalah yang Diselesaikan
Banyak orang menerima tautan penipuan (undangan palsu, pesan bank, promo e-commerce palsu) lewat WhatsApp, SMS, atau email. Mereka kesulitan membedakan tautan asli dan tiruan sebelum telanjur mengklik.

## Target Pengguna
- Pengguna umum yang ingin mengecek tautan mencurigakan dengan cepat tanpa login.
- Mahasiswa/perekrut IT yang menilai proyek portofolio keamanan web & full-stack.

## Fitur MVP (Scope Dibatasi)
1. **Input & Validasi URL:** Form tunggal untuk menempelkan tautan, otomatis menambahkan skema jika kurang dan menolak input tidak valid.
2. **Analisis Heuristik Lokal (Server-Side):**
   - Deteksi *typosquatting* terhadap daftar domain populer (perbankan, e-commerce, instansi).
   - Deteksi karakter mencurigakan (*punycode*, subdomain berlebihan, penggunaan IP langsung).
   - Pemeriksaan status dan masa berlaku sertifikat SSL/TLS.
   - Pelacakan rantai *redirect* secara aman (maksimal 5 lompatan, timeout 5 detik).
3. **Integrasi Reputasi Eksternal (Opsional via Env):** Cek status tautan lewat API publik (misalnya Google Safe Browsing / VirusTotal) jika API key tersedia; tetap berjalan normal dalam mode heuristik bila key kosong.
4. **Halaman / Panel Hasil Risiko:**
   - Skor risiko 0–100 beserta label (**Aman**, **Waspada**, **Berbahaya**).
   - Daftar temuan spesifik beserta penjelasan singkat bahasa manusia.
   - Visualisasi rantai *redirect* (Asal → Perantara → Tujuan akhir).
5. **Riwayat Lokal:** Menyimpan 10 pengecekan terakhir di `localStorage` perangkat pengguna.

## Di Luar Scope MVP (Jangan Dikerjakan Dulu)
- Login/register pengguna dan database akun.
- Browser extension.
- Pemindaian *screenshot* atau QR code.
- Dashboard admin.

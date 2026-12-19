# testing.md

## Skenario Uji Inti
1. **URL Aman:** `https://example.com` -> Skor rendah (Aman), SSL valid.
2. **URL Phishing Simulasi (IP Langsung):** `http://198.51.100.10/login-bank` -> Skor tinggi (Waspada/Berbahaya), indikator HTTP & IP langsung muncul.
3. **URL Typosquatting:** `https://b-c-a-klik-verifikasi.example` atau variasi karakter mirip -> Indikator kemiripan/kata kunci sensitif terdeteksi.
4. **Input Invalid:** `bukan-url` atau `javascript:alert(1)` -> Ditolak 400 dengan pesan jelas.
5. **Uji SSRF:** `http://localhost:3000` dan `http://127.0.0.1` -> Wajib diblokir oleh `ssrfGuard.ts`.
6. **Uji Timeout/Unreachable:** Domain mati -> Tidak crash, mengembalikan hasil heuristik dengan catatan gagal dijangkau.

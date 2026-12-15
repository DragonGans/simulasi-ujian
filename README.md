# Simulasi Ujian & Mode Belajar

Aplikasi web **HTML, CSS, Vanilla JS** + Vercel Serverless Functions dengan **Supabase Cloud Sync** — siap langsung di-deploy ke **Vercel**.

## Fitur Utama

1. **Dashboard Utama (`index.html`) — Bebas Akses Tanpa Login**
   - Pilih langsung paket soal dari Bank Soal Cloud (atau pakai file JSON/CSV sementara dari perangkat).
   - Atur durasi ujian (menit) serta opsi **Acak Soal** & **Acak Pilihan Jawaban**.
   - Pilih mode: **Mode Belajar** atau **Simulasi Ujian**.

2. **Mode Belajar (Koreksi Langsung)**
   - Tampilan putih bersih tanpa batas waktu.
   - Pilihan ganda langsung dikoreksi benar/salah lengkap dengan kunci & pembahasan.
   - Soal esai dilengkapi tombol **Periksa Jawaban** & evaluasi mandiri, serta fitur **Latih Ulang Soal Salah**.

3. **Simulasi Ujian (Mode Pengawasan Ketat & Fullscreen)**
   - Wajib masuk mode **Layar Penuh (Fullscreen)**.
   - Blokir klik kanan, blok teks, copy-paste, cetak halaman (`@media print`), dan shortcut DevTools/pencarian.
   - Deteksi keluar layar penuh, pindah tab, atau kehilangan fokus jendela (Google/AI/aplikasi lain) dengan batas maksimal **3 pelanggaran** sebelum ujian otomatis dikunci dan dikirim.
   - Laporan pengawasan tampil pada halaman hasil ujian.

4. **Halaman Bank Soal (`bank-soal.html`)**
   - Menjelajahi & pratinjau seluruh paket soal resmi tanpa login.
   - Mengajukan penambahan paket baru, perbaikan butir soal, atau penghapusan paket ke antrean persetujuan serta memantau status pengajuan.

## Deploy ke Vercel
1. Jalankan [supabase-schema.sql](supabase-schema.sql) di **Supabase → SQL Editor**.
2. Push project ke repository GitHub (**disarankan Private repo**), lalu import ke **Vercel**.
3. Masukkan Environment Variables sesuai `.env.example` di **Vercel → Settings → Environment Variables**, lalu **Redeploy**.

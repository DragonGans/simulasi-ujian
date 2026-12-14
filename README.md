# Simulasi Ujian & Mode Belajar

Aplikasi web statis murni (**HTML, CSS, Vanilla JS**) tanpa dependency maupun proses build — siap langsung di-upload ke **Vercel**.

## Fitur Utama

1. **Seluruh Fitur Simulasi Ujian**
   - Upload soal **JSON / CSV** (drag & drop atau pilih file) untuk pilihan ganda 3/4/5 opsi (ABC/ABCD/ABCDE) dan esai.
   - Input soal manual lengkap dengan upload gambar (PNG/JPG/WebP/GIF maks 2 MB, tersimpan offline dalam JSON).
   - **Manajemen Bank Soal** lokal (`localStorage`): simpan banyak paket soal, ganti nama, ganti file, hapus, dan pilih aktif.
   - **Mode Ujian Berwaktu**: timer hitung mundur, indikator urgent (≤ 1 menit), tandai review, palet nomor soal, simpan otomatis saat reload, dan halaman hasil dengan penilaian esai (0–100).
   - Unduh paket soal ke JSON sebagai cadangan.

2. **Fitur Tambahan: Mode Belajar (Koreksi Langsung)**
   - Tanpa batas waktu agar fokus memahami materi.
   - **Pilihan Ganda**: begitu opsi dipilih, jawaban langsung dikoreksi (hijau jika benar, merah jika salah disertai penandaan kunci jawaban yang benar + pembahasan bila tersedia).
   - **Esai**: tombol **Periksa Jawaban** langsung menampilkan jawaban acuan & pembahasan, ditambah tombol evaluasi mandiri (*Benar / Sebagian 50% / Perlu Dipelajari*).
   - Statistik langsung di header (**Benar**, **Salah**, **Akurasi %**) dan palet nomor soal berkode warna hijau/merah.
   - Tombol **Coba Ulang** per soal dan **Latih Ulang Soal Salah** pada halaman ringkasan.
   - Opsi **Acak Soal** & **Acak Jawaban** (kunci jawaban A–E otomatis ikut menyesuaikan, urutan asli tetap aman).
   - Dukungan kolom/field opsional `explanation` / `pembahasan` di JSON, CSV, maupun editor manual.

## Cara Upload ke Vercel

### Opsi 1: Via GitHub (Paling Mudah)
1. Push isi folder `simulasi-ujian/` ke repository GitHub.
2. Buka [vercel.com/new](https://vercel.com/new) → Import repository.
3. Framework Preset: **Other** (biarkan Build Command kosong, Output Directory `.`).
4. Klik **Deploy**.

### Opsi 2: Via Vercel CLI
```bash
npm i -g vercel
cd simulasi-ujian
vercel --prod
```

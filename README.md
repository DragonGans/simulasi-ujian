# Simulasi Ujian & Mode Belajar (Cloud Sync Ready)

Aplikasi web **HTML, CSS, Vanilla JS** + 1 Vercel Serverless Function (`api/bank.js`) tanpa dependency npm — siap langsung di-upload ke **GitHub → Vercel**.

## Fitur Utama

1. **Seluruh Fitur Simulasi Ujian**
   - Upload soal **JSON / CSV** (drag & drop atau pilih file) untuk pilihan ganda 3/4/5 opsi (ABC/ABCD/ABCDE) dan esai.
   - Input soal manual lengkap dengan upload gambar (PNG/JPG/WebP/GIF maks 2 MB, tersimpan offline dalam JSON).
   - **Manajemen Bank Soal**: simpan banyak paket soal, ganti nama, ganti file, hapus, dan pilih aktif.
   - **Mode Ujian Berwaktu**: timer hitung mundur, indikator urgent (≤ 1 menit), tandai review, palet nomor soal, simpan otomatis saat reload, dan halaman hasil dengan penilaian esai (0–100).
   - Opsi **Acak Soal** & **Acak Jawaban** (kunci A–E otomatis menyesuaikan).

2. **Mode Belajar (Koreksi Langsung)**
   - Tampilan putih bersih tanpa batas waktu.
   - **Pilihan Ganda**: begitu opsi dipilih, jawaban langsung dikoreksi (hijau jika benar, merah jika salah + penandaan kunci jawaban & pembahasan).
   - **Esai**: tombol **Periksa Jawaban** langsung menampilkan jawaban acuan & pembahasan + evaluasi mandiri (*Benar / Sebagian 50% / Perlu Dipelajari*).
   - Statistik langsung (**Benar**, **Salah**, **Akurasi %**), tombol **Coba Ulang** per soal, dan **Latih Ulang Soal Salah**.

3. **Cloud Sync Lintas Device (HP ↔ Laptop)**
   - Mendukung sinkronisasi Bank Soal otomatis lewat `/api/bank` (**Upstash Redis** di Vercel Storage atau **Supabase**).
   - Otomatis fallback ke `localStorage` jika database belum dihubungkan atau saat dijalankan di lokal.
   - Mendukung **PIN Cloud opsional** (`BANK_PIN`) agar hanya pemilik PIN yang bisa menambah/mengubah/menghapus soal di Cloud.

---

## Cara Upload ke Vercel + Aktifkan Cloud Sync

### 1. Deploy Project ke Vercel
1. Push folder ini ke GitHub.
2. Buka **Vercel Dashboard → Add New Project → Import repo**.
3. Framework Preset: **Other** (biarkan Build Command kosong, Output Directory `.`) → klik **Deploy**.

### 2. Aktifkan Cloud Sync (Pilih Salah Satu)

#### Jalur A — Upstash Redis (Paling Cepat, Langsung di Dashboard Vercel)
1. Di halaman project Vercel, buka tab **Storage → Create Database → Upstash Redis**.
2. Pilih region terdekat (misal Singapore) dan paket gratis → **Create** → **Connect Project**.
3. Vercel otomatis mengisi `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` (atau `KV_REST_API_*`).
4. Buka tab **Deployments → Redeploy** sekali.
5. Selesai! Buka Bank Soal, badge otomatis berubah hijau menjadi **Cloud Sync Aktif · Upstash**.

#### Jalur B — Supabase (Cocok untuk Banyak Soal Bergambar)
1. Buat project gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, jalankan isi file `supabase-schema.sql`.
3. Di **Vercel → Project Settings → Environment Variables**, tambahkan:
   - `SUPABASE_URL` = Project URL Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = Service Role Key (dari Supabase → Settings → API)
4. **Redeploy** di Vercel. Badge akan berubah menjadi **Cloud Sync Aktif · Supabase**.

### 3. (Opsional) Pasang PIN Pengaman
Agar orang lain yang membuka link tidak bisa menghapus/mengubah Bank Soal:
- Di **Vercel → Settings → Environment Variables**, tambahkan:
  - `BANK_PIN` = PIN rahasiamu (misal `123456`)
- Lalu **Redeploy**. Membuka & mengerjakan soal tetap bebas, sedangkan upload/rename/hapus soal akan meminta PIN.

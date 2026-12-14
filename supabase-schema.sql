-- Jalankan sekali di Supabase -> SQL Editor -> New Query -> Run
create table if not exists public.question_sets (
  id text primary key,
  name text not null,
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index untuk urutan paket soal terbaru
create index if not exists question_sets_updated_at_idx
  on public.question_sets (updated_at desc);

-- Aktifkan RLS agar tabel tidak bisa diakses langsung dari publik tanpa melewati /api/bank (Vercel)
alter table public.question_sets enable row level security;

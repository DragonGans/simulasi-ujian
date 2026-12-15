-- Jalankan di Supabase -> SQL Editor -> New Query -> Run
-- 1. Tabel Bank Soal Resmi
create table if not exists public.question_sets (
  id text primary key,
  name text not null,
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists question_sets_updated_at_idx
  on public.question_sets (updated_at desc);

alter table public.question_sets enable row level security;

-- 2. Tabel Antrean Permintaan Perubahan Bank Soal dari Pengguna (untuk Approval Admin)
create table if not exists public.bank_requests (
  id text primary key,
  action text not null check (action in ('create', 'update', 'delete')),
  target_set_id text,
  target_set_name text not null,
  proposed_name text,
  proposed_questions jsonb,
  requester_name text not null default 'Pengguna',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists bank_requests_status_created_idx
  on public.bank_requests (status, created_at desc);

alter table public.bank_requests enable row level security;

-- 3. Izin akses penuh ke service_role (dipakai oleh Vercel Serverless Functions)
grant usage on schema public to service_role;
grant all privileges on table public.question_sets to service_role;
grant all privileges on table public.bank_requests to service_role;

-- 1. Tabel anti-replay nonce & rate limit berbasis IP hash
create table if not exists public.submission_guard (
  id uuid primary key default gen_random_uuid(),
  nonce text unique,
  ip_hash text not null,
  kind text not null,
  created_at timestamptz not null default now()
);

create index if not exists submission_guard_ip_idx on public.submission_guard (ip_hash, kind, created_at desc);
alter table public.submission_guard enable row level security;

-- 2. Tutup SEMUA celah INSERT langsung dari ANON_KEY publik (wajib lewat server API!)
drop policy if exists "Community can post community stories" on public.stories;
drop policy if exists "Public insert comments" on public.comments;
drop policy if exists "Public insert ripples" on public.ripples;
drop policy if exists "Public insert whispers" on public.whispers;
drop policy if exists "Public insert whisper_replies" on public.whisper_replies;

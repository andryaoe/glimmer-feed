create table if not exists public.whispers (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  city text not null default 'Earth',
  message text not null,
  warmth_count integer not null default 0,
  replies_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.whisper_replies (
  id uuid primary key default gen_random_uuid(),
  whisper_id uuid not null references public.whispers(id) on delete cascade,
  author_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_whisper_reply()
returns trigger as $$
begin
  update public.whispers set replies_count = replies_count + 1 where id = new.whisper_id;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_whisper_reply_created on public.whisper_replies;
create trigger on_whisper_reply_created
  after insert on public.whisper_replies
  for each row execute function public.handle_new_whisper_reply();

create or replace function public.increment_whisper_warmth(p_whisper_id uuid)
returns void as $$
begin
  update public.whispers set warmth_count = warmth_count + 1 where id = p_whisper_id;
end;
$$ language plpgsql security definer;

alter table public.whispers enable row level security;
alter table public.whisper_replies enable row level security;

drop policy if exists "Public read whispers" on public.whispers;
create policy "Public read whispers" on public.whispers for select using (true);

drop policy if exists "Public insert whispers" on public.whispers;
create policy "Public insert whispers" on public.whispers for insert with check (true);

drop policy if exists "Public read whisper_replies" on public.whisper_replies;
create policy "Public read whisper_replies" on public.whisper_replies for select using (true);

drop policy if exists "Public insert whisper_replies" on public.whisper_replies;
create policy "Public insert whisper_replies" on public.whisper_replies for insert with check (true);

insert into public.whispers (author_name, city, message)
values ('Glimmer Host', 'Global', 'Welcome to the Whisper Wall. Leave one good thing from your day for the next stranger scrolling here.');

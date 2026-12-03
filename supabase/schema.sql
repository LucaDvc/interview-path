create table if not exists public.progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.progress enable row level security;

grant select, insert, update, delete on public.progress to authenticated;

create policy "read own progress" on public.progress
  for select using (auth.uid() = user_id);

create policy "add own progress" on public.progress
  for insert with check (auth.uid() = user_id);

create policy "change own progress" on public.progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "delete own progress" on public.progress
  for delete using (auth.uid() = user_id);

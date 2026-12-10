-- Appliqué au projet Supabase obarber-demo le 2026-12-10.
create table public.demo_events (
  id bigint generated always as identity primary key,
  room text not null check (room ~ '^[a-z0-9-]{3,32}$'),
  client_id text not null check (char_length(client_id) <= 40),
  kind text not null check (kind in ('reset','add','arrive','take','addItem','removeItem','finish','undoFinish','pay','loyalty','close')),
  action jsonb not null check (pg_column_size(action) < 6000),
  created_at timestamptz not null default now()
);
create index demo_events_room_id on public.demo_events (room, id);
create index demo_events_room_kind on public.demo_events (room, kind, id desc);
alter table public.demo_events enable row level security;
create policy "demo read" on public.demo_events for select to anon, authenticated using (true);
create policy "demo insert" on public.demo_events for insert to anon, authenticated with check (true);
alter publication supabase_realtime add table public.demo_events;

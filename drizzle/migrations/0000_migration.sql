create table public.ai_cache (hash text primary key, response text not null, created_at timestamptz not null default now());
alter table public.ai_cache enable row level security;
grant all on public.ai_cache to service_role;
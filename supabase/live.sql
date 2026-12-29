create table live_sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, code text unique, token_hash text unique, created_at timestamptz not null default now(), seen_at timestamptz);
create table live_tasks (id uuid primary key default gen_random_uuid(), session_id uuid not null references live_sessions on delete cascade, user_id uuid not null, prompt text, plan jsonb not null, status text not null default 'pending', results jsonb not null default '[]', created_at timestamptz not null default now());
alter table live_sessions enable row level security;
alter table live_tasks enable row level security;

-- ─────────────────────────────────────────────────────────────────
-- Mò Mò long-term memory store.
-- One row per signed-in user. `facts` is a JSONB array of short
-- third-person sentences the assistant chose to remember
-- (e.g. ["User's cat is named 小白.", "User lives in Singapore."]).
-- ─────────────────────────────────────────────────────────────────

create table if not exists public.momo_facts (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  facts      jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Row-level security: each user may only read/write THEIR own row.
-- The /api/momo route uses the service-role key (bypasses RLS) for
-- the actual reads/writes, but RLS still protects direct client
-- access if anyone tries to query from the browser.
alter table public.momo_facts enable row level security;

drop policy if exists momo_facts_self_read on public.momo_facts;
create policy momo_facts_self_read
  on public.momo_facts for select
  using (auth.uid() = user_id);

drop policy if exists momo_facts_self_write on public.momo_facts;
create policy momo_facts_self_write
  on public.momo_facts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Optional touch-trigger so updated_at stays accurate even when the
-- route writes via service role (which still goes through PG).
create or replace function public.momo_facts_touch()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists momo_facts_touch on public.momo_facts;
create trigger momo_facts_touch
  before update on public.momo_facts
  for each row execute function public.momo_facts_touch();

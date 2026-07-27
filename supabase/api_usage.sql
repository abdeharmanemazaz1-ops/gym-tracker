-- Tracks daily Claude API usage per user so a single shared Anthropic key (held server-side
-- in the Vercel serverless functions) can't be run up without limit by any one account.

create table api_usage (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  date date not null,
  count integer not null default 0,
  unique (user_id, date)
);

alter table api_usage enable row level security;

-- Users can read their own usage (e.g. to show "X/20 analyses used today" in the UI later).
-- Writes only ever happen through try_increment_api_usage() below, never directly.
create policy "Users can read their own usage" on api_usage for select using (auth.uid() = user_id);

-- Atomically checks-and-increments today's usage count for the calling user (auth.uid()).
-- Returns true if the call is allowed (and records it), false if the daily limit is already hit.
-- SECURITY DEFINER so it can write regardless of the read-only RLS policy above, but it only
-- ever operates on auth.uid() — never a caller-supplied id — so one user can never affect another's count.
create or replace function try_increment_api_usage(p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_count integer;
  today date := current_date;
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select count into existing_count from api_usage where user_id = uid and date = today for update;

  if existing_count is null then
    insert into api_usage (user_id, date, count) values (uid, today, 1);
    return true;
  elsif existing_count < p_limit then
    update api_usage set count = existing_count + 1 where user_id = uid and date = today;
    return true;
  else
    return false;
  end if;
end;
$$;

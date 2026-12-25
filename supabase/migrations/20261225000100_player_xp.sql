-- M9.1: Secure player XP and level progression.
-- A workout can award player XP only once, enforced by the unique session_id.

create table if not exists public.player_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_xp integer not null default 0 check (total_xp >= 0),
  level integer not null default 1 check (level >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.xp_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null unique references public.workout_sessions(id) on delete cascade,
  xp_amount integer not null check (xp_amount > 0),
  completed_sets integer not null check (completed_sets > 0),
  created_at timestamptz not null default now()
);

alter table public.player_progress enable row level security;
alter table public.xp_transactions enable row level security;

drop policy if exists "Users can view their player progress" on public.player_progress;
create policy "Users can view their player progress"
  on public.player_progress for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can view their XP transactions" on public.xp_transactions;
create policy "Users can view their XP transactions"
  on public.xp_transactions for select
  to authenticated
  using (auth.uid() = user_id);

revoke insert, update, delete on public.player_progress from anon, authenticated;
revoke insert, update, delete on public.xp_transactions from anon, authenticated;
grant select on public.player_progress to authenticated;
grant select on public.xp_transactions to authenticated;

create or replace function public.complete_workout_and_award_xp(p_session_id uuid)
returns table (
  xp_awarded integer,
  total_xp integer,
  level integer,
  previous_level integer,
  level_up boolean,
  completed_sets integer,
  already_awarded boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_status text;
  v_completed_sets integer;
  v_xp_awarded integer := 0;
  v_total_xp integer := 0;
  v_previous_level integer := 1;
  v_level integer := 1;
  v_inserted_session uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication is required.';
  end if;

  select ws.status
    into v_status
    from public.workout_sessions as ws
    where ws.id = p_session_id
      and ws.user_id = v_user_id
    for update;

  if not found then
    raise exception 'Workout session not found or access denied.';
  end if;

  select count(*)::integer
    into v_completed_sets
    from public.set_logs as sl
    where sl.session_id = p_session_id
      and sl.completed = true;

  if v_status = 'in_progress' then
    update public.workout_sessions
      set status = 'completed',
          completed_at = coalesce(completed_at, now()),
          rest_status = 'idle',
          rest_ends_at = null,
          rest_remaining_seconds = 0
      where id = p_session_id
        and user_id = v_user_id;
  elsif v_status <> 'completed' then
    raise exception 'This workout cannot be completed from its current state.';
  end if;

  if v_completed_sets > 0 then
    v_xp_awarded := (v_completed_sets * 10) + 20;

    insert into public.xp_transactions (
      user_id, session_id, xp_amount, completed_sets
    )
    values (
      v_user_id, p_session_id, v_xp_awarded, v_completed_sets
    )
    on conflict (session_id) do nothing
    returning session_id into v_inserted_session;

    if v_inserted_session is not null then
      insert into public.player_progress (user_id, total_xp, level)
      values (v_user_id, v_xp_awarded, 1)
      on conflict (user_id) do update
        set total_xp = public.player_progress.total_xp + excluded.total_xp,
            updated_at = now()
      returning player_progress.total_xp
        into v_total_xp;
    else
      v_xp_awarded := 0;
    end if;
  end if;

  if v_total_xp = 0 then
    select coalesce(pp.total_xp, 0)
      into v_total_xp
      from public.player_progress as pp
      where pp.user_id = v_user_id;
    v_total_xp := coalesce(v_total_xp, 0);
  end if;

  select coalesce(pp.level, 1)
    into v_previous_level
    from public.player_progress as pp
    where pp.user_id = v_user_id;
  v_previous_level := coalesce(v_previous_level, 1);

  v_level := 1;
  while v_total_xp >= (25 * v_level * (v_level + 3)) loop
    v_level := v_level + 1;
  end loop;

  if v_total_xp > 0 then
    update public.player_progress
      set level = v_level,
          updated_at = now()
      where user_id = v_user_id;
  end if;

  return query
    select
      v_xp_awarded,
      v_total_xp,
      v_level,
      v_previous_level,
      v_level > v_previous_level,
      v_completed_sets,
      v_inserted_session is null and v_completed_sets > 0;
end;
$$;

revoke all on function public.complete_workout_and_award_xp(uuid) from public;
grant execute on function public.complete_workout_and_award_xp(uuid) to authenticated;

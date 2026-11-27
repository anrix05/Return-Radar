-- ReturnRadar Phase 5: Retry tracking, atomic reminder claiming, and 15-minute cron schedule

alter table public.reminders
  add column if not exists attempts integer not null default 0 check (attempts >= 0),
  add column if not exists max_attempts integer not null default 3 check (max_attempts >= 1);

-- Atomic claim RPC for send-reminders Edge Function.
-- Uses FOR UPDATE SKIP LOCKED so concurrent workers never double-claim a row.
-- Also recovers rows stuck in 'processing' for > 10 minutes and retries failed rows (< max_attempts).
create or replace function public.claim_due_reminders(p_batch_size integer default 50)
returns setof public.reminders
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with due as (
    select r.id
    from public.reminders r
    where
      (
        r.status = 'pending'
        and r.remind_at <= now()
      )
      or (
        r.status = 'processing'
        and r.claimed_at < now() - interval '10 minutes'
        and r.attempts < r.max_attempts
      )
      or (
        r.status = 'failed'
        and r.attempts < r.max_attempts
        and r.claimed_at < now() - interval '15 minutes'
      )
    order by r.remind_at asc
    limit greatest(1, least(p_batch_size, 200))
    for update skip locked
  )
  update public.reminders r
  set
    status = 'processing',
    claimed_at = now(),
    attempts = r.attempts + 1
  from due
  where r.id = due.id
  returning r.*;
end;
$$;

revoke all on function public.claim_due_reminders(integer) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(integer) to service_role;


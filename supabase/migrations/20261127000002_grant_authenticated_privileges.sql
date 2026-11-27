-- Grant table privileges to authenticated role (RLS policies enforce row-level isolation)
grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.purchases,
  public.deadlines,
  public.documents,
  public.reminders,
  public.push_subscriptions
to authenticated;

grant select on public.policy_presets to authenticated;


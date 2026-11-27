-- Grant table privileges to service_role (used by admin operations, Edge Functions, and account deletion)
grant usage on schema public to service_role;

grant all on
  public.profiles,
  public.purchases,
  public.deadlines,
  public.documents,
  public.reminders,
  public.push_subscriptions,
  public.policy_presets
to service_role;


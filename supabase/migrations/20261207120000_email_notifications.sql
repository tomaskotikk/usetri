-- E-mail notifications, fired from the database so they go out no matter where
-- the row came from (web, mobile app, SQL editor).
--
--   * a new offer (groups insert)  -> every user who hasn't opted out gets an e-mail
--   * a new account (auth.users insert) -> the admins get an e-mail
--
-- The database only says "this happened" to the web app (POST /api/notify) with
-- a shared secret. The web app looks up who to mail and sends it through Resend,
-- so no e-mail address ever leaves the server and the templates live in one place.
--
-- BEFORE RUNNING, put the two values into Vault (once, in the SQL editor):
--   select vault.create_secret('https://usetri.app/api/notify', 'notify_url');
--   select vault.create_secret('<the same value as NOTIFY_SECRET on Vercel>', 'notify_secret');

create extension if not exists pg_net with schema extensions;

-- Opt-out for the "new offer" e-mails. Unsubscribe links flip it.
alter table public.profiles
  add column if not exists notify_offers boolean not null default true;

create or replace function public.notify_app(p_kind text, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'notify_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'notify_secret';
  -- Not configured yet: stay silent rather than break the insert.
  if v_url is null or v_secret is null then
    return;
  end if;

  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('kind', p_kind) || p_payload,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
    timeout_milliseconds := 5000
  );
exception when others then
  -- A notification must never roll back the row that triggered it.
  raise warning 'notify_app(%) failed: %', p_kind, sqlerrm;
end;
$$;

revoke all on function public.notify_app(text, jsonb) from public, anon, authenticated;

create or replace function public.on_group_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_app('offer', jsonb_build_object('group_id', new.id));
  return new;
end;
$$;

drop trigger if exists groups_notify_created on public.groups;
create trigger groups_notify_created
  after insert on public.groups
  for each row execute function public.on_group_created();

create or replace function public.on_user_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_app('signup', jsonb_build_object('user_id', new.id));
  return new;
end;
$$;

drop trigger if exists users_notify_created on auth.users;
create trigger users_notify_created
  after insert on auth.users
  for each row execute function public.on_user_created();

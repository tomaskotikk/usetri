-- Admin panel: who is an admin, and two read-only functions that give admins the
-- numbers. Everything is gated inside the database, so neither the web nor the app
-- needs a service-role key, and a non-admin calling the RPC gets an error.

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- No policies: the table is only ever read through the security-definer functions below.
alter table public.admins enable row level security;

insert into public.admins (user_id)
select id from auth.users where lower(email) = 'tomaskotik08@gmail.com'
on conflict do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'users_total',     (select count(*) from auth.users),
    'users_today',     (select count(*) from auth.users where created_at >= date_trunc('day', now() at time zone 'Europe/Prague') at time zone 'Europe/Prague'),
    'users_7d',        (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'users_30d',       (select count(*) from auth.users where created_at >= now() - interval '30 days'),
    'active_7d',       (select count(*) from auth.users where last_sign_in_at >= now() - interval '7 days'),
    'google_users',    (select count(*) from auth.users where raw_app_meta_data->>'provider' = 'google'),
    'groups_total',    (select count(*) from public.groups),
    'groups_open',     (select count(*) from public.groups where not closed and seats_taken < seats_total),
    'seats_total',     (select coalesce(sum(seats_total), 0) from public.groups),
    'seats_taken',     (select coalesce(sum(seats_taken), 0) from public.groups),
    'members_total',   (select count(*) from public.group_members where role <> 'owner'),
    'payments_reported',  (select count(*) from public.payments where status = 'reported'),
    'payments_confirmed', (select count(*) from public.payments where status = 'confirmed'),
    'payments_volume',    (select coalesce(sum(amount), 0) from public.payments where status = 'confirmed'),
    'with_contacts',   (select count(*) from public.profiles
                        where coalesce(instagram, facebook, contact_email) is not null),
    'signups_by_day',  (
      select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'count', c) order by d), '[]'::jsonb)
      from (
        select gs as d,
               (select count(*) from auth.users u
                 where (u.created_at at time zone 'Europe/Prague')::date = gs::date) as c
        from generate_series((now() at time zone 'Europe/Prague')::date - 29,
                             (now() at time zone 'Europe/Prague')::date, interval '1 day') gs
      ) days
    ),
    'top_services', (
      select coalesce(jsonb_agg(t order by t.groups desc), '[]'::jsonb)
      from (
        select s.slug, s.name, s.plan, count(g.id) as groups
        from public.groups g join public.services s on s.slug = g.service_slug
        group by s.slug, s.name, s.plan
        order by count(g.id) desc
        limit 6
      ) t
    )
  ) into result;

  return result;
end;
$$;

create or replace function public.admin_recent_users(p_limit int default 50)
returns table (
  id uuid,
  full_name text,
  email text,
  provider text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  groups_owned bigint,
  groups_joined bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select u.id,
         p.full_name,
         u.email::text,
         coalesce(u.raw_app_meta_data->>'provider', 'email'),
         u.created_at,
         u.last_sign_in_at,
         (select count(*) from public.group_members m where m.user_id = u.id and m.role = 'owner'),
         (select count(*) from public.group_members m where m.user_id = u.id and m.role <> 'owner')
  from auth.users u
  left join public.profiles p on p.id = u.id
  order by u.created_at desc
  limit least(greatest(p_limit, 1), 500);
end;
$$;

revoke all on function public.admin_stats() from public, anon;
revoke all on function public.admin_recent_users(int) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_recent_users(int) to authenticated;

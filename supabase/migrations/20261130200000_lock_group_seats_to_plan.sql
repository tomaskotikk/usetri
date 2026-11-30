-- A group can never offer more seats than the provider's official plan covers
-- (Spotify Duo = 2, Family = 6, …). Enforced in the database so neither the web,
-- the app nor a hand-crafted API call can list a fake headcount.
create or replace function public.enforce_group_seats_within_plan()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  plan_seats int;
begin
  select seats into plan_seats from public.services where slug = new.service_slug;
  if plan_seats is null then
    raise exception 'Unknown service %', new.service_slug;
  end if;
  if new.seats_total < 2 or new.seats_total > plan_seats then
    raise exception 'Plan % allows at most % seats', new.service_slug, plan_seats
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists groups_seats_within_plan on public.groups;
create trigger groups_seats_within_plan
  before insert or update of seats_total, service_slug on public.groups
  for each row execute function public.enforce_group_seats_within_plan();

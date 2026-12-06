-- Login e-mails inside a group, so the organizer and the people who joined can
-- reach each other even when nobody filled in contacts.
--
-- Who sees what:
--   * the organizer sees the e-mail of everyone in their group;
--   * a member sees only the organizer's e-mail (not other members').
-- Strangers get nothing. auth.users stays unreadable; this is the only window.

create or replace function public.group_member_emails(p_group uuid)
returns table (user_id uuid, email text)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select m.role from public.group_members m
    where m.group_id = p_group and m.user_id = auth.uid()
  )
  select u.id, u.email::text
  from public.group_members gm
  join auth.users u on u.id = gm.user_id
  where gm.group_id = p_group
    and gm.user_id <> auth.uid()
    and exists (select 1 from me)
    and ((select role from me) = 'owner' or gm.role = 'owner');
$$;

revoke all on function public.group_member_emails(uuid) from public, anon;
grant execute on function public.group_member_emails(uuid) to authenticated;

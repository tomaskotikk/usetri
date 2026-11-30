-- Contact links on a profile, so people who want to share a plan can reach each other.
-- Only handles are stored; the app builds the URLs itself.
alter table public.profiles
  add column if not exists instagram text,
  add column if not exists facebook text,
  add column if not exists contact_email text;

alter table public.profiles
  add constraint profiles_instagram_format check (instagram is null or instagram ~ '^[a-z0-9._]{1,30}$'),
  add constraint profiles_facebook_format check (facebook is null or facebook ~ '^(id:[0-9]{5,20}|[A-Za-z0-9.]{5,50})$'),
  add constraint profiles_contact_email_format check (contact_email is null or (length(contact_email) <= 254 and contact_email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'));

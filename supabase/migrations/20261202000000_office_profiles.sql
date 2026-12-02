-- Office profiles (RTM-12): each office has a public profile page with what it
-- handles, its address, hotline and office hours. Staff of an office keep their
-- own profile up to date; admins can edit any office.
-- Safe to run more than once.

alter table public.offices add column if not exists address text;

-- The DPWH office that covers Iligan is now the Iligan City District Engineering
-- Office (DPWH D.O. 14, s. 2022). Address from DPWH's own procurement notices.
update public.offices
set name = 'DPWH – Iligan City District Engineering Office',
    address = coalesce(address, 'Seminary Drive, Del Carmen, Iligan City')
where id = 'dpwh';

-- Only the profile fields can be edited, never kind / can_verify / name.
revoke update on public.offices from anon, authenticated;
grant update (handles, hotline, office_hours, address) on public.offices to authenticated;

-- Personnel and partners edit their own office; admins edit any office.
-- Pending accounts (not yet approved) cannot edit.
drop policy if exists "partners edit own office" on public.offices;
drop policy if exists "staff edit own office" on public.offices;
create policy "staff edit own office" on public.offices for update to authenticated
  using (
    (select private.is_admin())
    or (id = (select private.current_office()) and (select private.current_role())::text in ('personnel', 'partner'))
  )
  with check (
    (select private.is_admin())
    or (id = (select private.current_office()) and (select private.current_role())::text in ('personnel', 'partner'))
  );

-- Stamp the last change so the page can show "Updated <date>".
create or replace function private.touch_office()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists offices_touch on public.offices;
create trigger offices_touch before update on public.offices
  for each row execute function private.touch_office();

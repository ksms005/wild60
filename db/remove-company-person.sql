-- Company-level removal, retaining historical work and meeting records.
begin;
alter table public.company_people add column if not exists archived_at timestamptz;

-- Company creation uses create_company_with_owner; invitations use the admin
-- invitation function. Do not let a former member grant themselves access.
alter policy members_insert_self_or_admin on public.company_members
  with check (public.user_can_admin_company(company_id));

create policy members_delete_admin on public.company_members
  for delete to authenticated
  using (public.user_can_admin_company(company_id)
    and user_id <> (select auth.uid()) and role <> 'owner');

create or replace function public.guard_person_archive()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if (new.archived_at is distinct from old.archived_at)
     and (select auth.uid()) is not null
     and not public.user_can_admin_company(old.company_id) then
    raise exception 'Only company administrators may archive people';
  end if;
  return new;
end;
$$;
create trigger guard_person_archive before update on public.company_people
  for each row execute function public.guard_person_archive();

create or replace function public.remove_company_person(target_company uuid, target_person uuid)
returns void language plpgsql security invoker set search_path = ''
as $$
declare
  target_account uuid;
  target_role text;
begin
  if (select auth.uid()) is null or not public.user_can_admin_company(target_company) then
    raise exception 'Company administrator required';
  end if;
  select user_id into target_account from public.company_people
    where id=target_person and company_id=target_company and archived_at is null for update;
  if not found then raise exception 'Active person not found in this company'; end if;
  if target_account = (select auth.uid()) then raise exception 'You cannot remove yourself'; end if;
  if target_account is not null then
    select role into target_role from public.company_members
      where company_id=target_company and user_id=target_account;
    if target_role = 'owner' then raise exception 'Company owner cannot be removed'; end if;
    delete from public.company_members where company_id=target_company and user_id=target_account;
    if exists(select 1 from public.company_members where company_id=target_company and user_id=target_account) then
      raise exception 'Company membership could not be removed';
    end if;
  end if;
  delete from public.meeting_team_members where company_id=target_company and person_id=target_person;
  delete from public.org_position_assignments where company_id=target_company and person_id=target_person;
  update public.company_people set archived_at=now() where company_id=target_company and id=target_person;
end;
$$;
revoke all on function public.remove_company_person(uuid,uuid) from public, anon;
grant execute on function public.remove_company_person(uuid,uuid) to authenticated;
commit;

-- Administrateurs d'un groupe : le créateur peut donner à d'autres le droit de gérer les membres
-- (28/12/2026).
-- À coller une fois dans Supabase → SQL Editor → Run. Peut être relancé sans danger.
-- La dernière requête affiche « OK » pour chaque point en place. Aucune notification ne part.

begin;

-- 1. Un troisième rôle, à côté de « owner » (créateur) et « member » (membre).
alter table public.doc_members drop constraint if exists doc_members_role_check;
alter table public.doc_members add constraint doc_members_role_check
  check (role in ('owner', 'admin', 'member'));

-- 2. Qui peut inviter : le créateur, et les administrateurs qui ont rejoint le partage.
create or replace function public.tc_can_manage(d uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.tc_is_owner(d) or exists (
    select 1 from public.doc_members
    where doc_id = d and user_id = auth.uid() and role = 'admin' and status = 'joined');
$$;
revoke all on function public.tc_can_manage(uuid) from public, anon;
grant execute on function public.tc_can_manage(uuid) to authenticated;

drop policy if exists inviter on public.doc_members;
create policy inviter on public.doc_members for insert to authenticated
  with check (public.tc_can_manage(doc_id));

-- 3. Retirer quelqu'un : un administrateur retire seulement les simples membres.
drop policy if exists retirer on public.doc_members;
create policy retirer on public.doc_members for delete to authenticated
  using (user_id = (select auth.uid()) or public.tc_is_owner(doc_id)
    or (role = 'member' and public.tc_can_manage(doc_id)));

-- 4. Une invitation donne toujours le rôle de membre ; seul le vrai créateur est « owner ».
create or replace function public.tc_member_fill() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.pseudo := (select pseudo from public.members where user_id = new.user_id);
  new.invited_by := (select pseudo from public.members where user_id = auth.uid());
  if new.user_id = auth.uid() and public.tc_is_owner(new.doc_id) then
    new.role := 'owner'; new.status := 'joined';
  else
    new.role := 'member'; new.status := 'invited';
  end if;
  return new;
end $$;

-- 5. Donner ou retirer le rôle : le créateur seulement, à quelqu'un qui a rejoint le partage.
create or replace function public.tc_doc_set_admin(p_doc uuid, p_user uuid, p_admin boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.tc_is_owner(p_doc) then
    raise exception 'Seul le créateur peut nommer un administrateur';
  end if;
  update public.doc_members set role = case when p_admin then 'admin' else 'member' end
    where doc_id = p_doc and user_id = p_user and role <> 'owner' and status = 'joined';
  if not found then raise exception 'Ce musicien n''a pas encore rejoint le groupe'; end if;
end $$;
revoke all on function public.tc_doc_set_admin(uuid, uuid, boolean) from public, anon;
grant execute on function public.tc_doc_set_admin(uuid, uuid, boolean) to authenticated;

commit;

-- L'API relit tout de suite les fonctions disponibles.
notify pgrst, 'reload schema';

-- Vérification : trois lignes, toutes à « OK ».
select 'Rôle administrateur' as point,
  case when pg_get_constraintdef((select oid from pg_constraint
      where conname = 'doc_members_role_check')) like '%admin%' then 'OK' else 'À REFAIRE' end as etat
union all
select 'Inviter et retirer',
  case when (select count(*) from pg_policies where schemaname = 'public'
      and tablename = 'doc_members' and policyname in ('inviter', 'retirer')
      and coalesce(qual, '') || coalesce(with_check, '') like '%tc_can_manage%') = 2
    then 'OK' else 'À REFAIRE' end
union all
select 'Rôle donné par le créateur seulement',
  case when has_function_privilege('authenticated', 'public.tc_doc_set_admin(uuid,uuid,boolean)', 'execute')
    and not has_function_privilege('anon', 'public.tc_doc_set_admin(uuid,uuid,boolean)', 'execute')
    and not has_column_privilege('authenticated', 'public.doc_members', 'role', 'update')
    then 'OK' else 'À REFAIRE' end;

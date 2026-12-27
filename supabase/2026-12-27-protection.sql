-- Protection des données (relecture du 27/12/2026, voir supabase/SECURITE.md).
-- À coller une fois dans Supabase → SQL Editor → Run. Peut être relancé sans danger.
-- La dernière requête affiche « OK » pour chaque point en place.

begin;

-- 1. Partages (groupes, setlists, cours) : un membre pouvait s'en déclarer propriétaire, puis les supprimer.
--    Un compte ne peut plus changer le propriétaire ; seules les fonctions du serveur le peuvent.
create or replace function public.tc_doc_keep_owner() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') then
    new.id := old.id;
    new.owner := old.owner;
    new.kind := old.kind;
  end if;
  return new;
end $$;
drop trigger if exists tc_doc_keep_owner on public.shared_docs;
create trigger tc_doc_keep_owner before update on public.shared_docs
  for each row execute function public.tc_doc_keep_owner();
revoke all on function public.tc_doc_keep_owner() from public, anon, authenticated;

-- 2. Invitations : accepter une invitation ne change que son état, jamais le partage concerné.
revoke update on public.doc_members from anon, authenticated;
grant update (status) on public.doc_members to authenticated;

-- 3. Sessions : même règle qu'avant (le créateur est verrouillé, sauf pour l'administrateur),
--    mais la suppression d'un compte peut confier la session à quelqu'un d'autre.
create or replace function public.tc_ses_keep_owner() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated')
     and new.created_by is distinct from old.created_by and not public.tc_is_admin() then
    new.created_by := old.created_by;
    new.created_pseudo := old.created_pseudo;
  end if;
  return new;
end $$;
drop trigger if exists tc_ses_keep_owner on public.sessions;
create trigger tc_ses_keep_owner before update on public.sessions
  for each row execute function public.tc_ses_keep_owner();
revoke all on function public.tc_ses_keep_owner() from public, anon, authenticated;

-- 4. Suppression de son propre compte. Tout se fait d'un bloc : en cas d'erreur, rien n'est effacé.
--    Partages et sessions passent à la personne la plus ancienne ; sans personne, ils sont effacés.
create or replace function public.tc_delete_account() returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  my_pseudo text;
  item record;
  heir uuid;
begin
  if me is null then raise exception 'Connecte-toi pour supprimer ton compte'; end if;
  if public.tc_is_admin() then
    raise exception 'Le compte administrateur ne se supprime pas depuis l''appli';
  end if;
  select pseudo into my_pseudo from public.members where user_id = me;

  for item in select id from public.shared_docs where owner = me loop
    heir := (select user_id from public.doc_members
      where doc_id = item.id and user_id <> me and status = 'joined'
      order by created_at, user_id limit 1);
    if heir is not null then
      update public.shared_docs set owner = heir where id = item.id;
      update public.doc_members set role = 'owner' where doc_id = item.id and user_id = heir;
    end if;
  end loop;

  for item in select id from public.sessions where created_by = me loop
    heir := coalesce(
      (select user_id from public.session_admins
        where session_id = item.id and user_id <> me order by created_at, user_id limit 1),
      (select user_id from public.session_members
        where session_id = item.id and user_id <> me order by joined_at, user_id limit 1));
    if heir is not null then
      update public.sessions set created_by = heir,
        created_pseudo = (select pseudo from public.members where user_id = heir)
      where id = item.id;
    end if;
  end loop;

  -- Tables sans lien automatique avec le compte.
  delete from public.app_errors where user_id = me;
  delete from public.app_pings where user_id = me;
  delete from public.feedback where user_id = me;
  delete from public.tc_roles where user_id = me;

  -- Tout le reste (profil, synchro, sauvegardes, messages, amis, catalogue…) part avec le compte.
  delete from auth.users where id = me;

  -- Pseudo noté sur le travail des autres.
  if my_pseudo is not null then
    update public.shared_docs set updated_by = null where updated_by = my_pseudo;
    update public.doc_members set invited_by = null where invited_by = my_pseudo;
    update public.session_rep set updated_by = null where updated_by = my_pseudo;
  end if;
end $$;
revoke all on function public.tc_delete_account() from public, anon;
grant execute on function public.tc_delete_account() to authenticated;

commit;

-- Vérification : trois lignes, toutes à « OK ».
select 'Propriétaire des partages verrouillé' as point,
  case when exists (select 1 from pg_trigger where tgname = 'tc_doc_keep_owner') then 'OK' else 'À REFAIRE' end as etat
union all
select 'Invitations : seul l''état peut changer',
  case when has_column_privilege('authenticated', 'public.doc_members', 'status', 'update')
    and not has_column_privilege('authenticated', 'public.doc_members', 'doc_id', 'update')
    then 'OK' else 'À REFAIRE' end
union all
select 'Suppression de compte possible',
  case when has_function_privilege('authenticated', 'public.tc_delete_account()', 'execute')
    and not has_function_privilege('anon', 'public.tc_delete_account()', 'execute')
    and has_table_privilege('auth.users', 'delete') then 'OK' else 'À REFAIRE' end;

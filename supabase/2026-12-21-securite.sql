-- Corrections de sécurité issues de la relecture du 21/12/2026 (voir supabase/SECURITE.md).
-- Sans effet sur l'appli : à coller une fois dans Supabase → SQL Editor → Run.

-- 1. TRUNCATE (vider une table entière, sans tenir compte des règles RLS) n'a rien à faire chez les visiteurs ni les comptes.
--    L'API ne permet pas de l'utiliser aujourd'hui, mais on retire le droit par précaution, y compris pour les futures tables.
revoke truncate on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate on tables from anon, authenticated;

-- 2. Sessions : un co-administrateur pouvait changer le créateur d'une session (created_by),
--    puis la supprimer. Le créateur ne peut désormais être changé que par l'administrateur de l'appli.
create or replace function public.tc_ses_keep_owner() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.created_by is distinct from old.created_by and not public.tc_is_admin() then
    new.created_by := old.created_by;
    new.created_pseudo := old.created_pseudo;
  end if;
  return new;
end $$;
drop trigger if exists tc_ses_keep_owner on public.sessions;
create trigger tc_ses_keep_owner before update on public.sessions for each row execute function public.tc_ses_keep_owner();
revoke all on function public.tc_ses_keep_owner() from public, anon, authenticated;

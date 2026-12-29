-- ReelMate Band et ReelMate Teach : le serveur refuse lui aussi de créer un groupe ou une fiche de
-- cours à qui n'y a pas droit (29/12/2026). Jusqu'ici, seule l'appli cachait le bouton.
-- PAS ENCORE APPLIQUÉ : attend l'accord de Camille.
-- À coller une fois dans Supabase → SQL Editor → Run. Peut être relancé sans danger.
-- La dernière requête affiche « OK ». Rien n'est supprimé, et aucune notification ne part.
--
-- Ne change rien pour les groupes et les cours qui existent : leurs membres et leurs invités
-- continuent de les lire et de les modifier.

begin;

-- 1. Un partage est un groupe ou un cours d'après son contenu, ou son titre s'il est ancien.
create or replace function public.tc_doc_app(p_title text, p_data jsonb) returns text
language sql immutable set search_path = public as $$
  select case
    when p_data ? 'band' or p_title like '👥 Groupe · %' then 'band'
    when p_data ? 'cours' or p_title like '🎓 Cours · %' then 'teach'
  end;
$$;

-- 2. Qui peut en créer : l'administrateur, les testeurs, et les rôles donnés dans la Modération.
create or replace function public.tc_can_create(p_app text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.tc_is_admin() or exists (
    select 1 from public.tc_roles
    where user_id = auth.uid() and not blocked
      and (beta or superbeta or (p_app = 'band' and plus) or (p_app = 'teach' and teach)));
$$;
revoke all on function public.tc_can_create(text) from public, anon;
grant execute on function public.tc_can_create(text) to authenticated;

-- 3. Contrôle à la création, et si un autre partage (setlist, céilí) devient un groupe ou un cours.
create or replace function public.tc_check_doc_app() returns trigger
language plpgsql set search_path = public as $$
declare app text := public.tc_doc_app(new.title, new.data);
begin
  -- Sans compte connecté, c'est une opération faite dans Supabase même.
  if app is null or auth.uid() is null then return new; end if;
  if tg_op = 'UPDATE' and public.tc_doc_app(old.title, old.data) is not distinct from app then
    return new;
  end if;
  if not public.tc_can_create(app) then
    raise exception 'Accès à demander dans ReelMate Band ou ReelMate Teach';
  end if;
  return new;
end $$;

drop trigger if exists tc_check_doc_app on public.shared_docs;
create trigger tc_check_doc_app before insert or update of title, data on public.shared_docs
  for each row execute function public.tc_check_doc_app();

commit;

-- Vérification : une ligne, à « OK ».
select 'Création des groupes et des cours' as point,
  case when exists (select 1 from pg_trigger
      where tgname = 'tc_check_doc_app' and tgrelid = 'public.shared_docs'::regclass)
    then 'OK' else 'À REFAIRE' end as etat;

-- Pour revenir en arrière :
--   drop trigger if exists tc_check_doc_app on public.shared_docs;

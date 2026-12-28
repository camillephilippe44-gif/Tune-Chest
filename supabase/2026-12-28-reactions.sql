-- Réagir par un smiley : messages privés et messages de session (28/12/2026).
-- À coller une fois dans Supabase → SQL Editor → Run. Peut être relancé sans danger.
-- La dernière requête affiche « OK » pour chaque point en place. Aucune notification ne part.

begin;

-- 1. Messages privés : la réaction est gardée avec le message. La règle « marquer lu » s'applique
-- aussi ici : seul le destinataire réagit, et seulement aux messages qu'il a reçus.
alter table public.messages add column if not exists reaction text;
alter table public.messages drop constraint if exists messages_reaction_check;
alter table public.messages add constraint messages_reaction_check
  check (reaction is null or (char_length(reaction) between 1 and 8 and reaction !~ '[[:alnum:][:space:]<>]'));
grant update (reaction) on public.messages to authenticated;

-- 2. Messages de session : une réaction par personne et par message, supprimée avec le message ou
-- le compte.
create table if not exists public.session_reactions (
  post_id uuid not null references public.session_posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  smiley text not null
    check (char_length(smiley) between 1 and 8 and smiley !~ '[[:alnum:][:space:]<>]'),
  primary key (post_id, user_id)
);
create index if not exists session_reactions_user on public.session_reactions(user_id);

alter table public.session_reactions enable row level security;
revoke all on public.session_reactions from anon, authenticated;
grant select, insert, update, delete on public.session_reactions to authenticated;

drop policy if exists "voir les réactions" on public.session_reactions;
create policy "voir les réactions" on public.session_reactions for select to authenticated
  using (not public.tc_user_blocked(user_id) or user_id = (select auth.uid()));
drop policy if exists "réagir" on public.session_reactions;
create policy "réagir" on public.session_reactions for insert to authenticated
  with check (user_id = (select auth.uid()) and not public.tc_is_blocked());
drop policy if exists "changer sa réaction" on public.session_reactions;
create policy "changer sa réaction" on public.session_reactions for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and not public.tc_is_blocked());
drop policy if exists "retirer sa réaction" on public.session_reactions;
create policy "retirer sa réaction" on public.session_reactions for delete to authenticated
  using (user_id = (select auth.uid()));

commit;

-- L'API relit tout de suite les tables et les colonnes disponibles.
notify pgrst, 'reload schema';

-- Vérification : trois lignes, toutes à « OK ».
select 'Réactions aux messages privés' as point,
  case when has_column_privilege('authenticated', 'public.messages', 'reaction', 'update')
    and not has_column_privilege('anon', 'public.messages', 'reaction', 'update')
    then 'OK' else 'À REFAIRE' end as etat
union all
select 'Le texte des messages reste protégé',
  case when has_column_privilege('authenticated', 'public.messages', 'read_at', 'update')
    and not has_column_privilege('authenticated', 'public.messages', 'body', 'update')
    then 'OK' else 'À REFAIRE' end
union all
select 'Réactions aux messages de session',
  case when (select relrowsecurity from pg_class where oid = 'public.session_reactions'::regclass)
    and (select count(*) from pg_policies
      where schemaname = 'public' and tablename = 'session_reactions') = 4
    and has_table_privilege('authenticated', 'public.session_reactions', 'insert')
    and not has_table_privilege('anon', 'public.session_reactions', 'select')
    then 'OK' else 'À REFAIRE' end;

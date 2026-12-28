-- Messages : réagir par un smiley à un message reçu (28/12/2026).
-- À coller une fois dans Supabase → SQL Editor → Run. Peut être relancé sans danger.
-- La dernière requête affiche « OK » pour chaque point en place.
--
-- La règle « marquer lu » s'applique aussi ici : seul le destinataire réagit, et seulement aux
-- messages qu'il a reçus. Aucune notification ne part.

begin;

alter table public.messages add column if not exists reaction text;

alter table public.messages drop constraint if exists messages_reaction_check;
alter table public.messages add constraint messages_reaction_check
  check (reaction is null or (char_length(reaction) between 1 and 8 and reaction !~ '[[:alnum:][:space:]<>]'));

grant update (reaction) on public.messages to authenticated;

commit;

-- L'API relit tout de suite les colonnes disponibles.
notify pgrst, 'reload schema';

-- Vérification : deux lignes, toutes à « OK ».
select 'Réaction gardée avec le message' as point,
  case when exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'messages' and column_name = 'reaction')
    then 'OK' else 'À REFAIRE' end as etat
union all
select 'Le destinataire ne change que « lu » et la réaction',
  case when has_column_privilege('authenticated', 'public.messages', 'reaction', 'update')
    and has_column_privilege('authenticated', 'public.messages', 'read_at', 'update')
    and not has_column_privilege('authenticated', 'public.messages', 'body', 'update')
    and not has_column_privilege('anon', 'public.messages', 'reaction', 'update')
    then 'OK' else 'À REFAIRE' end;

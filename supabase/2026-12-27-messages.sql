-- Messages : corriger un message que l'on a envoyé (supprimer est déjà permis).
-- À coller une fois dans Supabase → SQL Editor → Run. Peut être relancé sans danger.
-- La dernière requête affiche « OK » pour chaque point en place.

begin;

alter table public.messages add column if not exists edited_at timestamp with time zone;

-- Le destinataire marque un message comme lu ; il ne peut plus changer le texte de l'autre.
revoke update on public.messages from anon, authenticated;
grant update (read_at) on public.messages to authenticated;

-- Seul l'auteur corrige son message. La date et l'état « lu » ne changent pas, et aucune
-- notification ne part.
create or replace function public.tc_edit_message(message_id uuid, new_body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.tc_is_blocked() then
    raise exception 'Modification impossible avec ce compte';
  end if;
  if char_length(btrim(coalesce(new_body, ''))) = 0 or char_length(new_body) > 2000 then
    raise exception 'Le message doit avoir entre 1 et 2000 caractères';
  end if;
  update public.messages m set body = new_body, edited_at = now()
  where m.id = message_id and m.from_user = auth.uid()
    and not exists (
      select 1 from public.blocks b where b.user_id = m.to_user and b.blocked = m.from_user
    );
  if not found then raise exception 'Ce message n''existe plus'; end if;
end $$;
revoke all on function public.tc_edit_message(uuid, text) from public, anon;
grant execute on function public.tc_edit_message(uuid, text) to authenticated;

commit;

-- L'API relit tout de suite les fonctions disponibles.
notify pgrst, 'reload schema';

-- Vérification : trois lignes, toutes à « OK ».
select 'Date de modification' as point,
  case when exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'messages' and column_name = 'edited_at')
    then 'OK' else 'À REFAIRE' end as etat
union all
select 'Corriger ses messages',
  case when has_function_privilege('authenticated', 'public.tc_edit_message(uuid, text)', 'execute')
    and not has_function_privilege('anon', 'public.tc_edit_message(uuid, text)', 'execute')
    then 'OK' else 'À REFAIRE' end
union all
select 'Le destinataire ne change que « lu »',
  case when has_column_privilege('authenticated', 'public.messages', 'read_at', 'update')
    and not has_column_privilege('authenticated', 'public.messages', 'body', 'update')
    then 'OK' else 'À REFAIRE' end;

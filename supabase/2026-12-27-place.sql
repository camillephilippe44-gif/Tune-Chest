-- Place : garder moins de sauvegardes par compte, mais remonter plus loin (8 semaines au lieu de
-- 30 jours), et vider les vieux compteurs d'écrans des statistiques.
-- À coller une fois dans Supabase → SQL Editor → Run. Peut être relancé sans danger.
-- Rien n'est effacé tout de suite : la règle s'applique à chaque compte à sa prochaine sauvegarde.
-- La dernière requête affiche « OK » pour chaque point en place, puis la place occupée.

begin;

-- Gardées : les 3 dernières, la dernière de chaque jour sur 7 jours, de chaque semaine sur 8 semaines.
create or replace function public.tc_prune() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.backups b
  where b.user_id = new.user_id
    and b.id not in (
      select id from public.backups where user_id = new.user_id order by created_at desc limit 3)
    and b.id not in (
      select distinct on ((created_at at time zone 'Europe/Paris')::date) id
      from public.backups
      where user_id = new.user_id and created_at > now() - interval '7 days'
      order by (created_at at time zone 'Europe/Paris')::date, created_at desc)
    and b.id not in (
      select distinct on (date_trunc('week', created_at at time zone 'Europe/Paris')) id
      from public.backups
      where user_id = new.user_id and created_at > now() - interval '56 days'
      order by date_trunc('week', created_at at time zone 'Europe/Paris'), created_at desc);
  return null;
end $$;

CREATE OR REPLACE FUNCTION public.tc_ping(p_day date, p_dev text, p_ver text, p_device text, p_space text, p_lang text, p_inst boolean, p_beta boolean, p_uses jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u jsonb := '{}'::jsonb;
begin
  if p_day is null or p_day < current_date - 1 or p_day > current_date + 1 or p_dev is null or char_length(p_dev) not between 4 and 40 then return; end if;
  if jsonb_typeof(p_uses) = 'object' then
    select coalesce(jsonb_object_agg(left(key, 40), least(value::int, 100000)), '{}'::jsonb) into u
      from (select key, value from jsonb_each_text(p_uses) where value ~ '^[0-9]{1,6}$' limit 80) x;
  end if;
  insert into app_pings(day, dev_id, user_id, app_version, device, space, lang, installed, beta, uses)
  values (p_day, p_dev, auth.uid(), left(p_ver, 20), left(p_device, 20), left(p_space, 4), left(p_lang, 5), p_inst, p_beta, u)
  on conflict (day, dev_id) do update set user_id = coalesce(excluded.user_id, app_pings.user_id),
    app_version = excluded.app_version, device = excluded.device, space = excluded.space, lang = excluded.lang,
    installed = excluded.installed, beta = excluded.beta, uses = excluded.uses, last_at = now();
  if random() < 0.01 then
    delete from app_pings where day < current_date - 400;
    -- Le tableau de bord ne regarde les écrans ouverts que sur 30 jours.
    update app_pings set uses = '{}'::jsonb where day < current_date - 35 and uses <> '{}'::jsonb;
  end if;
end $function$;

commit;

select 'Sauvegardes moins nombreuses' as point,
  case when pg_get_functiondef('public.tc_prune()'::regprocedure) like '%56 days%'
    then 'OK' else 'À REFAIRE' end as etat
union all
select 'Vieilles statistiques allégées',
  case when exists (select 1 from pg_proc where proname = 'tc_ping' and prosrc like '%- 35%')
    then 'OK' else 'À REFAIRE' end
union all
select 'Place : toute la base', pg_size_pretty(pg_database_size(current_database()))
union all
select 'Place : ' || t, pg_size_pretty(pg_total_relation_size(('public.' || t)::regclass))
from unnest(array['backups', 'sync_state', 'public_catalogs', 'shared_docs', 'app_pings']) t
union all
select 'Nombre de sauvegardes', count(*)::text from public.backups
union all
select 'Nombre de comptes', count(*)::text from auth.users;

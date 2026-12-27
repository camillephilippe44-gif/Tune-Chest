-- Remplaçants d'un groupe (27/12/2026). À coller une fois dans Supabase → SQL Editor → Run.
-- Peut être relancé sans danger. La dernière requête affiche « OK » pour chaque point en place.
--
-- Un remplaçant n'est jamais membre du groupe : il reçoit seulement la copie d'UN concert
-- (`data` : date, lieu, infos, setlists). Il la lit, et répond ; il ne peut rien changer d'autre.

begin;

create table if not exists public.band_guests (
  id uuid primary key default gen_random_uuid(),
  doc_id uuid not null references public.shared_docs(id) on delete cascade,
  event_id text not null check (char_length(event_id) between 1 and 60),
  guest uuid not null references auth.users(id) on delete cascade,
  guest_pseudo text,
  created_by uuid references auth.users(id) on delete set null,
  created_pseudo text,
  status text not null default 'invited' check (status in ('invited', 'yes', 'no')),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 1000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (doc_id, event_id, guest)
);
create index if not exists band_guests_guest on public.band_guests(guest);

-- Ce que l'appli envoie n'est jamais cru sur parole : auteur, pseudos et réponse viennent du serveur.
create or replace function public.tc_guest_fill() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.guest = auth.uid() then raise exception 'Tu ne peux pas te remplacer toi-même'; end if;
    if exists (select 1 from public.blocks where user_id = new.guest and blocked = auth.uid()) then
      raise exception 'Ce musicien ne peut pas être invité';
    end if;
    if (select count(*) from public.band_guests where doc_id = new.doc_id) >= 500 then
      raise exception 'Trop d''invitations pour ce groupe';
    end if;
    new.created_by := auth.uid();
    new.created_pseudo := (select pseudo from public.members where user_id = auth.uid());
    new.guest_pseudo := (select pseudo from public.members where user_id = new.guest);
    new.status := 'invited';
    new.created_at := now();
    new.answered_at := null;
  elsif new.created_by is null then
    -- Compte de l'auteur supprimé : son pseudo part avec lui.
    new.created_pseudo := null;
  end if;
  if tg_op = 'INSERT' or new.data is distinct from old.data then new.updated_at := now(); end if;
  return new;
end $$;
drop trigger if exists tc_guest_fill on public.band_guests;
create trigger tc_guest_fill before insert or update on public.band_guests
  for each row execute function public.tc_guest_fill();
revoke all on function public.tc_guest_fill() from public, anon, authenticated;

alter table public.band_guests enable row level security;
drop policy if exists "voir remplacement" on public.band_guests;
create policy "voir remplacement" on public.band_guests for select to authenticated
  using (guest = auth.uid() or public.tc_is_member(doc_id, true));
drop policy if exists "appeler remplaçant" on public.band_guests;
create policy "appeler remplaçant" on public.band_guests for insert to authenticated
  with check (public.tc_is_member(doc_id, true));
drop policy if exists "mettre à jour remplacement" on public.band_guests;
create policy "mettre à jour remplacement" on public.band_guests for update to authenticated
  using (public.tc_is_member(doc_id, true)) with check (public.tc_is_member(doc_id, true));
drop policy if exists "retirer remplacement" on public.band_guests;
create policy "retirer remplacement" on public.band_guests for delete to authenticated
  using (guest = auth.uid() or public.tc_is_member(doc_id, true));

revoke all on public.band_guests from public, anon, authenticated;
grant select, delete on public.band_guests to authenticated;
grant insert (doc_id, event_id, guest, data) on public.band_guests to authenticated;
grant update (data) on public.band_guests to authenticated;

-- Réponse du remplaçant : seule chose qu'il peut écrire.
create or replace function public.tc_guest_answer(p_id uuid, p_yes boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.band_guests
    set status = case when p_yes then 'yes' else 'no' end, answered_at = now()
    where id = p_id and guest = auth.uid();
  if not found then raise exception 'Cette invitation n''existe plus'; end if;
end $$;
revoke all on function public.tc_guest_answer(uuid, boolean) from public, anon;
grant execute on function public.tc_guest_answer(uuid, boolean) to authenticated;

commit;

notify pgrst, 'reload schema';

-- Vérification : trois lignes, toutes à « OK ».
select 'Invitations des remplaçants protégées' as point,
  case when (select relrowsecurity from pg_class where oid = 'public.band_guests'::regclass)
    and (select count(*) from pg_policies where tablename = 'band_guests') = 4
    then 'OK' else 'À REFAIRE' end as etat
union all
select 'Sans compte, rien n''est visible',
  case when not has_table_privilege('anon', 'public.band_guests', 'select') then 'OK' else 'À REFAIRE' end
union all
select 'Le remplaçant peut répondre, et rien d''autre',
  case when has_function_privilege('authenticated', 'public.tc_guest_answer(uuid,boolean)', 'execute')
    and not has_column_privilege('authenticated', 'public.band_guests', 'status', 'update')
    then 'OK' else 'À REFAIRE' end;

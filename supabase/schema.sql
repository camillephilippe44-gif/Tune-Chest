-- Schéma Supabase de ReelMate, généré le 2026-12-21 par tools/schema_from_csv.py
-- depuis supabase/export-schema.sql. Photo de référence : ne pas exécuter tel quel. Secrets masqués.

-- ======================================================================
-- Tables
-- ======================================================================

create table if not exists public.app_errors (
  id bigint generated always as identity not null,
  created_at timestamp with time zone not null default now(),
  client_at timestamp with time zone,
  user_id uuid default auth.uid(),
  msg text not null,
  src text,
  stack text,
  screen text,
  app_version text,
  device text,
  ua text
);

create table if not exists public.app_pings (
  day date not null,
  dev_id text not null,
  user_id uuid,
  app_version text,
  device text,
  space text,
  lang text,
  installed boolean,
  beta boolean,
  uses jsonb not null default '{}'::jsonb,
  first_at timestamp with time zone not null default now(),
  last_at timestamp with time zone not null default now()
);

create table if not exists public.backups (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  created_at timestamp with time zone not null default now(),
  nt integer not null default 0,
  ns integer not null default 0,
  dev text,
  data jsonb not null
);

create table if not exists public.blocks (
  user_id uuid not null default auth.uid(),
  blocked uuid not null,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.doc_members (
  doc_id uuid not null,
  user_id uuid not null,
  pseudo text,
  role text not null default 'member'::text,
  status text not null default 'invited'::text,
  invited_by text,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.feedback (
  id bigint generated always as identity not null,
  created_at timestamp with time zone not null default now(),
  user_id uuid default auth.uid(),
  name text,
  kind text not null default 'autre'::text,
  body text not null,
  app_version text,
  device text,
  status text not null default 'nouveau'::text
);

create table if not exists public.friend_requests (
  from_user uuid not null default auth.uid(),
  to_user uuid not null,
  status text not null default 'pending'::text,
  from_pseudo text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.members (
  user_id uuid not null default auth.uid(),
  pseudo text,
  created_at timestamp with time zone not null default now(),
  avatar text,
  prenom text,
  nom text,
  instr text
);

create table if not exists public.messages (
  id uuid not null default gen_random_uuid(),
  from_user uuid not null default auth.uid(),
  to_user uuid not null,
  from_pseudo text,
  body text not null,
  created_at timestamp with time zone not null default now(),
  read_at timestamp with time zone
);

create table if not exists public.public_catalogs (
  user_id uuid not null default auth.uid(),
  pseudo text,
  profile_id text,
  profile_name text,
  nt integer not null default 0,
  ns integer not null default 0,
  data jsonb not null,
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.push_subs (
  endpoint text not null,
  user_id uuid not null default auth.uid(),
  p256dh text not null,
  auth text not null,
  dev text,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.session_admins (
  session_id uuid not null,
  user_id uuid not null,
  pseudo text,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.session_members (
  session_id uuid not null,
  user_id uuid not null default auth.uid(),
  pseudo text,
  joined_at timestamp with time zone not null default now()
);

create table if not exists public.session_posts (
  id uuid not null default gen_random_uuid(),
  session_id uuid not null,
  user_id uuid not null default auth.uid(),
  pseudo text,
  body text not null,
  announce boolean not null default false,
  until date,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.session_rep (
  session_id uuid not null,
  data jsonb not null default '{"sets": [], "tunes": []}'::jsonb,
  updated_by text,
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.session_rsvp (
  session_id uuid not null,
  user_id uuid not null default auth.uid(),
  occ date not null,
  going boolean not null default true,
  pseudo text,
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.sessions (
  id uuid not null default gen_random_uuid(),
  name text not null,
  lieu text,
  ville text,
  freq text not null default 'weekly'::text,
  weekday integer,
  nth integer,
  date date,
  heure text,
  info text,
  created_by uuid not null default auth.uid(),
  created_pseudo text,
  created_at timestamp with time zone not null default now(),
  departement text,
  adresse text,
  lat double precision,
  lon double precision,
  rep boolean not null default true,
  kind text not null default 'session'::text,
  link text
);

create table if not exists public.shared_docs (
  id uuid not null default gen_random_uuid(),
  kind text not null,
  owner uuid not null default auth.uid(),
  title text,
  rev bigint not null default 1,
  data jsonb not null,
  updated_at timestamp with time zone not null default now(),
  updated_by text
);

create table if not exists public.shares (
  id uuid not null default gen_random_uuid(),
  from_user uuid not null default auth.uid(),
  to_user uuid not null,
  from_pseudo text,
  label text,
  msg text,
  nt integer not null default 0,
  ns integer not null default 0,
  payload jsonb not null,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.sync_state (
  user_id uuid not null default auth.uid(),
  rev bigint not null default 1,
  data jsonb not null,
  dev text,
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.tc_roles (
  user_id uuid not null,
  beta boolean not null default false,
  honor boolean not null default false,
  blocked boolean not null default false,
  updated_at timestamp with time zone not null default now(),
  superbeta boolean not null default false,
  plus boolean not null default false,
  teach boolean not null default false
);

-- ======================================================================
-- Contraintes
-- ======================================================================

alter table app_errors add constraint app_errors_app_version_check CHECK ((char_length(app_version) <= 20));

alter table app_errors add constraint app_errors_device_check CHECK ((char_length(device) <= 20));

alter table app_errors add constraint app_errors_msg_check CHECK (((char_length(msg) >= 1) AND (char_length(msg) <= 500)));

alter table app_errors add constraint app_errors_pkey PRIMARY KEY (id);

alter table app_errors add constraint app_errors_screen_check CHECK ((char_length(screen) <= 40));

alter table app_errors add constraint app_errors_src_check CHECK ((char_length(src) <= 300));

alter table app_errors add constraint app_errors_stack_check CHECK ((char_length(stack) <= 2000));

alter table app_errors add constraint app_errors_ua_check CHECK ((char_length(ua) <= 200));

alter table app_pings add constraint app_pings_dev_id_check CHECK (((char_length(dev_id) >= 4) AND (char_length(dev_id) <= 40)));

alter table app_pings add constraint app_pings_pkey PRIMARY KEY (day, dev_id);

alter table backups add constraint backups_pkey PRIMARY KEY (id);

alter table backups add constraint backups_taille CHECK ((pg_column_size(data) < 8000000));

alter table backups add constraint backups_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table blocks add constraint blocks_blocked_fkey FOREIGN KEY (blocked) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table blocks add constraint blocks_pkey PRIMARY KEY (user_id, blocked);

alter table blocks add constraint blocks_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table doc_members add constraint doc_members_doc_id_fkey FOREIGN KEY (doc_id) REFERENCES shared_docs(id) ON DELETE CASCADE;

alter table doc_members add constraint doc_members_pkey PRIMARY KEY (doc_id, user_id);

alter table doc_members add constraint doc_members_role_check CHECK ((role = ANY (ARRAY['owner'::text, 'member'::text])));

alter table doc_members add constraint doc_members_status_check CHECK ((status = ANY (ARRAY['invited'::text, 'joined'::text])));

alter table doc_members add constraint doc_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table feedback add constraint feedback_body_check CHECK (((char_length(body) >= 3) AND (char_length(body) <= 4000)));

alter table feedback add constraint feedback_kind_check CHECK ((kind = ANY (ARRAY['bug'::text, 'idee'::text, 'autre'::text])));

alter table feedback add constraint feedback_pkey PRIMARY KEY (id);

alter table feedback add constraint feedback_status_check CHECK ((status = ANY (ARRAY['nouveau'::text, 'vu'::text, 'fait'::text, 'rejete'::text])));

alter table friend_requests add constraint friend_requests_check CHECK ((from_user <> to_user));

alter table friend_requests add constraint friend_requests_from_user_fkey FOREIGN KEY (from_user) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table friend_requests add constraint friend_requests_pkey PRIMARY KEY (from_user, to_user);

alter table friend_requests add constraint friend_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'refused'::text])));

alter table friend_requests add constraint friend_requests_to_user_fkey FOREIGN KEY (to_user) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table members add constraint members_avatar_taille CHECK (((avatar IS NULL) OR ((char_length(avatar) <= 10000) AND (avatar ~~ 'data:image/%'::text))));

alter table members add constraint members_noms_taille CHECK (((COALESCE(char_length(prenom), 0) <= 40) AND (COALESCE(char_length(nom), 0) <= 40)));

alter table members add constraint members_pkey PRIMARY KEY (user_id);

alter table members add constraint members_pseudo_check CHECK (((char_length(pseudo) >= 2) AND (char_length(pseudo) <= 30)));

alter table members add constraint members_pseudo_key UNIQUE (pseudo);

alter table members add constraint members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table messages add constraint messages_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 2000)));

alter table messages add constraint messages_from_user_fkey FOREIGN KEY (from_user) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table messages add constraint messages_pkey PRIMARY KEY (id);

alter table messages add constraint messages_to_user_fkey FOREIGN KEY (to_user) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public_catalogs add constraint pubcat_taille CHECK ((pg_column_size(data) < 6000000));

alter table public_catalogs add constraint public_catalogs_pkey PRIMARY KEY (user_id);

alter table public_catalogs add constraint public_catalogs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table push_subs add constraint push_subs_pkey PRIMARY KEY (endpoint, user_id);

alter table push_subs add constraint push_subs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table session_admins add constraint session_admins_pkey PRIMARY KEY (session_id, user_id);

alter table session_admins add constraint session_admins_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;

alter table session_admins add constraint session_admins_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table session_members add constraint session_members_pkey PRIMARY KEY (session_id, user_id);

alter table session_members add constraint session_members_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;

alter table session_members add constraint session_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table session_posts add constraint session_posts_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 1000)));

alter table session_posts add constraint session_posts_pkey PRIMARY KEY (id);

alter table session_posts add constraint session_posts_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;

alter table session_posts add constraint session_posts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table session_rep add constraint session_rep_pkey PRIMARY KEY (session_id);

alter table session_rep add constraint session_rep_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;

alter table session_rep add constraint session_rep_taille CHECK ((pg_column_size(data) < 3000000));

alter table session_rsvp add constraint session_rsvp_pkey PRIMARY KEY (session_id, user_id, occ);

alter table session_rsvp add constraint session_rsvp_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;

alter table session_rsvp add constraint session_rsvp_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table sessions add constraint sessions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table sessions add constraint sessions_freq_check CHECK ((freq = ANY (ARRAY['weekly'::text, 'monthly'::text, 'once'::text, 'other'::text])));

alter table sessions add constraint sessions_name_check CHECK (((char_length(name) >= 2) AND (char_length(name) <= 80)));

alter table sessions add constraint sessions_nth_check CHECK (((nth >= 1) AND (nth <= 5)));

alter table sessions add constraint sessions_pkey PRIMARY KEY (id);

alter table sessions add constraint sessions_weekday_check CHECK (((weekday >= 0) AND (weekday <= 6)));

alter table shared_docs add constraint shared_docs_kind_check CHECK ((kind = ANY (ARRAY['setlist'::text, 'kelly'::text])));

alter table shared_docs add constraint shared_docs_owner_fkey FOREIGN KEY (owner) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table shared_docs add constraint shared_docs_pkey PRIMARY KEY (id);

alter table shared_docs add constraint shdoc_taille CHECK ((pg_column_size(data) < 4000000));

alter table shares add constraint shares_from_user_fkey FOREIGN KEY (from_user) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table shares add constraint shares_msg_check CHECK (((msg IS NULL) OR (char_length(msg) <= 200)));

alter table shares add constraint shares_pkey PRIMARY KEY (id);

alter table shares add constraint shares_taille CHECK ((pg_column_size(payload) < 3000000));

alter table shares add constraint shares_to_user_fkey FOREIGN KEY (to_user) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table sync_state add constraint sync_state_pkey PRIMARY KEY (user_id);

alter table sync_state add constraint sync_state_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table sync_state add constraint sync_taille CHECK ((pg_column_size(data) < 8000000));

alter table tc_roles add constraint tc_roles_pkey PRIMARY KEY (user_id);

-- ======================================================================
-- Index
-- ======================================================================

CREATE INDEX app_errors_created ON public.app_errors USING btree (created_at);

CREATE INDEX app_pings_user ON public.app_pings USING btree (user_id, last_at DESC);

CREATE INDEX backups_user_date ON public.backups USING btree (user_id, created_at DESC);

CREATE INDEX doc_members_user ON public.doc_members USING btree (user_id);

CREATE INDEX friend_requests_to ON public.friend_requests USING btree (to_user);

CREATE UNIQUE INDEX members_pseudo_ci ON public.members USING btree (lower(pseudo));

CREATE INDEX messages_from ON public.messages USING btree (from_user, created_at DESC);

CREATE INDEX messages_to ON public.messages USING btree (to_user, created_at DESC);

CREATE INDEX push_subs_user ON public.push_subs USING btree (user_id);

CREATE INDEX session_members_user ON public.session_members USING btree (user_id);

CREATE INDEX session_posts_ses ON public.session_posts USING btree (session_id, created_at DESC);

CREATE INDEX sessions_dep ON public.sessions USING btree (departement);

CREATE INDEX shares_to ON public.shares USING btree (to_user, created_at DESC);

-- ======================================================================
-- Sécurité par ligne (RLS)
-- ======================================================================

alter table public.app_errors enable row level security;

alter table public.app_pings enable row level security;

alter table public.backups enable row level security;

alter table public.blocks enable row level security;

alter table public.doc_members enable row level security;

alter table public.feedback enable row level security;

alter table public.friend_requests enable row level security;

alter table public.members enable row level security;

alter table public.messages enable row level security;

alter table public.public_catalogs enable row level security;

alter table public.push_subs enable row level security;

alter table public.session_admins enable row level security;

alter table public.session_members enable row level security;

alter table public.session_posts enable row level security;

alter table public.session_rep enable row level security;

alter table public.session_rsvp enable row level security;

alter table public.sessions enable row level security;

alter table public.shared_docs enable row level security;

alter table public.shares enable row level security;

alter table public.sync_state enable row level security;

alter table public.tc_roles enable row level security;

-- ======================================================================
-- Règles d'accès
-- ======================================================================

create policy ae_adm on public.app_errors as PERMISSIVE for ALL to authenticated
  using ((lower((auth.jwt() ->> 'email'::text)) = 'camille.philippe44@gmail.com'::text))
  with check ((lower((auth.jwt() ->> 'email'::text)) = 'camille.philippe44@gmail.com'::text));

create policy ae_ins on public.app_errors as PERMISSIVE for INSERT to anon, authenticated
  with check (((user_id IS NULL) OR (user_id = auth.uid())));

create policy "ajouter mes sauvegardes" on public.backups as PERMISSIVE for INSERT to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "lire mes sauvegardes" on public.backups as PERMISSIVE for SELECT to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy "supprimer mes sauvegardes" on public.backups as PERMISSIVE for DELETE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy "mes blocages" on public.blocks as PERMISSIVE for ALL to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy accepter on public.doc_members as PERMISSIVE for UPDATE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy inviter on public.doc_members as PERMISSIVE for INSERT to authenticated
  with check (tc_is_owner(doc_id));

create policy retirer on public.doc_members as PERMISSIVE for DELETE to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) OR tc_is_owner(doc_id)));

create policy "voir membres" on public.doc_members as PERMISSIVE for SELECT to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) OR tc_is_member(doc_id, false) OR tc_is_owner(doc_id)));

create policy fb_adm on public.feedback as PERMISSIVE for ALL to authenticated
  using ((lower((auth.jwt() ->> 'email'::text)) = 'camille.philippe44@gmail.com'::text))
  with check ((lower((auth.jwt() ->> 'email'::text)) = 'camille.philippe44@gmail.com'::text));

create policy fb_ins on public.feedback as PERMISSIVE for INSERT to anon, authenticated
  with check (((status = 'nouveau'::text) AND ((user_id IS NULL) OR (user_id = auth.uid()))));

create policy demander on public.friend_requests as PERMISSIVE for INSERT to authenticated
  with check (((from_user = ( SELECT auth.uid() AS uid)) AND (status = 'pending'::text) AND (NOT tc_is_blocked()) AND (NOT tc_fr_reverse(to_user))));

create policy repondre on public.friend_requests as PERMISSIVE for UPDATE to authenticated
  using ((to_user = ( SELECT auth.uid() AS uid)))
  with check (((to_user = ( SELECT auth.uid() AS uid)) AND (status = ANY (ARRAY['accepted'::text, 'refused'::text]))));

create policy retirer on public.friend_requests as PERMISSIVE for DELETE to authenticated
  using (((to_user = ( SELECT auth.uid() AS uid)) OR ((from_user = ( SELECT auth.uid() AS uid)) AND (status <> 'refused'::text))));

create policy "voir mes demandes" on public.friend_requests as PERMISSIVE for SELECT to authenticated
  using (((from_user = ( SELECT auth.uid() AS uid)) OR (to_user = ( SELECT auth.uid() AS uid)) OR tc_is_admin()));

create policy "créer mon pseudo" on public.members as PERMISSIVE for INSERT to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "modifier mon pseudo" on public.members as PERMISSIVE for UPDATE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy tc_blk_ins on public.members as RESTRICTIVE for INSERT to authenticated
  with check ((NOT tc_is_blocked()));

create policy tc_blk_upd on public.members as RESTRICTIVE for UPDATE to authenticated
  using ((NOT tc_is_blocked()));

create policy "voir les pseudos" on public.members as PERMISSIVE for SELECT to authenticated
  using (true);

create policy "envoyer un message" on public.messages as PERMISSIVE for INSERT to authenticated
  with check ((from_user = ( SELECT auth.uid() AS uid)));

create policy "marquer lu" on public.messages as PERMISSIVE for UPDATE to authenticated
  using ((to_user = ( SELECT auth.uid() AS uid)))
  with check ((to_user = ( SELECT auth.uid() AS uid)));

create policy "supprimer un message" on public.messages as PERMISSIVE for DELETE to authenticated
  using (((from_user = ( SELECT auth.uid() AS uid)) OR (to_user = ( SELECT auth.uid() AS uid))));

create policy tc_blk_ins on public.messages as RESTRICTIVE for INSERT to authenticated
  with check ((NOT tc_is_blocked()));

create policy tc_blk_sel on public.messages as RESTRICTIVE for SELECT to public
  using (((NOT tc_user_blocked(from_user)) OR (from_user = auth.uid()) OR tc_is_admin()));

create policy tc_blk_upd on public.messages as RESTRICTIVE for UPDATE to authenticated
  using ((NOT tc_is_blocked()));

create policy "voir mes messages" on public.messages as PERMISSIVE for SELECT to authenticated
  using (((from_user = ( SELECT auth.uid() AS uid)) OR (to_user = ( SELECT auth.uid() AS uid))));

create policy "catalogues des amis" on public.public_catalogs as PERMISSIVE for SELECT to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) OR tc_are_friends(user_id, ( SELECT auth.uid() AS uid)) OR tc_is_admin()));

create policy "mettre à jour mon catalogue" on public.public_catalogs as PERMISSIVE for UPDATE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "publier mon catalogue" on public.public_catalogs as PERMISSIVE for INSERT to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "retirer mon catalogue" on public.public_catalogs as PERMISSIVE for DELETE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy tc_blk_ins on public.public_catalogs as RESTRICTIVE for INSERT to authenticated
  with check ((NOT tc_is_blocked()));

create policy tc_blk_sel on public.public_catalogs as RESTRICTIVE for SELECT to public
  using (((NOT tc_user_blocked(user_id)) OR (user_id = auth.uid()) OR tc_is_admin()));

create policy tc_blk_upd on public.public_catalogs as RESTRICTIVE for UPDATE to authenticated
  using ((NOT tc_is_blocked()));

create policy "mes abonnements" on public.push_subs as PERMISSIVE for ALL to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "ajouter admin" on public.session_admins as PERMISSIVE for INSERT to authenticated
  with check (tc_ses_admin(session_id));

create policy "retirer admin" on public.session_admins as PERMISSIVE for DELETE to authenticated
  using (tc_ses_admin(session_id));

create policy "voir admins" on public.session_admins as PERMISSIVE for SELECT to authenticated
  using (true);

create policy "s'inscrire" on public.session_members as PERMISSIVE for INSERT to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "se désinscrire" on public.session_members as PERMISSIVE for DELETE to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) OR (EXISTS ( SELECT 1
   FROM sessions s
  WHERE ((s.id = session_members.session_id) AND (s.created_by = ( SELECT auth.uid() AS uid)))))));

create policy "voir inscrits" on public.session_members as PERMISSIVE for SELECT to authenticated
  using (true);

create policy "effacer un message de session" on public.session_posts as PERMISSIVE for DELETE to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) OR tc_ses_admin(session_id)));

create policy "lire les messages de session" on public.session_posts as PERMISSIVE for SELECT to authenticated
  using (true);

create policy tc_blk_ins on public.session_posts as RESTRICTIVE for INSERT to authenticated
  with check ((NOT tc_is_blocked()));

create policy tc_blk_sel on public.session_posts as RESTRICTIVE for SELECT to public
  using (((NOT tc_user_blocked(user_id)) OR (user_id = auth.uid()) OR tc_is_admin()));

create policy tc_blk_upd on public.session_posts as RESTRICTIVE for UPDATE to authenticated
  using ((NOT tc_is_blocked()));

create policy "écrire dans une session" on public.session_posts as PERMISSIVE for INSERT to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "gérer répertoire officiel" on public.session_rep as PERMISSIVE for ALL to authenticated
  using (tc_ses_admin(session_id))
  with check (tc_ses_admin(session_id));

create policy tc_blk_ins on public.session_rep as RESTRICTIVE for INSERT to authenticated
  with check ((NOT tc_is_blocked()));

create policy tc_blk_upd on public.session_rep as RESTRICTIVE for UPDATE to authenticated
  using ((NOT tc_is_blocked()));

create policy "voir répertoire officiel" on public.session_rep as PERMISSIVE for SELECT to authenticated
  using (true);

create policy "ma présence" on public.session_rsvp as PERMISSIVE for ALL to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy tc_blk_ins on public.session_rsvp as RESTRICTIVE for INSERT to authenticated
  with check ((NOT tc_is_blocked()));

create policy tc_blk_upd on public.session_rsvp as RESTRICTIVE for UPDATE to authenticated
  using ((NOT tc_is_blocked()));

create policy "voir présences" on public.session_rsvp as PERMISSIVE for SELECT to authenticated
  using (true);

create policy "créer session" on public.sessions as PERMISSIVE for INSERT to authenticated
  with check ((created_by = ( SELECT auth.uid() AS uid)));

create policy "modifier session" on public.sessions as PERMISSIVE for UPDATE to authenticated
  using (tc_ses_admin(id))
  with check (true);

create policy "supprimer session" on public.sessions as PERMISSIVE for DELETE to authenticated
  using (((created_by = ( SELECT auth.uid() AS uid)) OR tc_is_admin()));

create policy tc_blk_ins on public.sessions as RESTRICTIVE for INSERT to authenticated
  with check ((NOT tc_is_blocked()));

create policy tc_blk_upd on public.sessions as RESTRICTIVE for UPDATE to authenticated
  using ((NOT tc_is_blocked()));

create policy "voir sessions" on public.sessions as PERMISSIVE for SELECT to authenticated
  using (true);

create policy "créer doc" on public.shared_docs as PERMISSIVE for INSERT to authenticated
  with check ((owner = ( SELECT auth.uid() AS uid)));

create policy "modifier doc" on public.shared_docs as PERMISSIVE for UPDATE to authenticated
  using (((owner = ( SELECT auth.uid() AS uid)) OR tc_is_member(id, true)));

create policy "supprimer doc" on public.shared_docs as PERMISSIVE for DELETE to authenticated
  using ((owner = ( SELECT auth.uid() AS uid)));

create policy "voir doc" on public.shared_docs as PERMISSIVE for SELECT to authenticated
  using (((owner = ( SELECT auth.uid() AS uid)) OR tc_is_member(id, false)));

create policy "envoyer un partage" on public.shares as PERMISSIVE for INSERT to authenticated
  with check ((from_user = ( SELECT auth.uid() AS uid)));

create policy "supprimer mes partages" on public.shares as PERMISSIVE for DELETE to authenticated
  using (((to_user = ( SELECT auth.uid() AS uid)) OR (from_user = ( SELECT auth.uid() AS uid))));

create policy tc_blk_ins on public.shares as RESTRICTIVE for INSERT to authenticated
  with check ((NOT tc_is_blocked()));

create policy tc_blk_sel on public.shares as RESTRICTIVE for SELECT to public
  using (((NOT tc_user_blocked(from_user)) OR (from_user = auth.uid()) OR tc_is_admin()));

create policy tc_blk_upd on public.shares as RESTRICTIVE for UPDATE to authenticated
  using ((NOT tc_is_blocked()));

create policy "voir mes partages" on public.shares as PERMISSIVE for SELECT to authenticated
  using (((to_user = ( SELECT auth.uid() AS uid)) OR (from_user = ( SELECT auth.uid() AS uid))));

create policy "créer ma synchro" on public.sync_state as PERMISSIVE for INSERT to authenticated
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "lire ma synchro" on public.sync_state as PERMISSIVE for SELECT to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy "modifier ma synchro" on public.sync_state as PERMISSIVE for UPDATE to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy tc_roles_admin_del on public.tc_roles as PERMISSIVE for DELETE to authenticated
  using (tc_is_admin());

create policy tc_roles_admin_ins on public.tc_roles as PERMISSIVE for INSERT to authenticated
  with check (tc_is_admin());

create policy tc_roles_admin_upd on public.tc_roles as PERMISSIVE for UPDATE to authenticated
  using (tc_is_admin())
  with check (tc_is_admin());

create policy tc_roles_read on public.tc_roles as PERMISSIVE for SELECT to public
  using (true);

-- ======================================================================
-- Fonctions
-- ======================================================================

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.tc_are_friends(x uuid, y uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.friend_requests
    where status = 'accepted' and ((from_user = x and to_user = y) or (from_user = y and to_user = x)));
$function$
;

CREATE OR REPLACE FUNCTION public.tc_doc_create(p_kind text, p_title text, p_data jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare d uuid;
begin
  insert into public.shared_docs(kind, title, data, updated_by) values (p_kind, p_title, p_data, (select pseudo from public.members where user_id = auth.uid())) returning id into d;
  insert into public.doc_members(doc_id, user_id) values (d, auth.uid());
  return d;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_doc_push(p_id uuid, p_rev bigint, p_data jsonb, p_title text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare r bigint;
begin
  update public.shared_docs set rev = rev + 1, data = p_data, title = coalesce(p_title, title), updated_at = now(),
    updated_by = (select pseudo from public.members where user_id = auth.uid())
  where id = p_id and rev = p_rev returning rev into r;
  return coalesce(r, -1);
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_err_prune()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin delete from public.app_errors where created_at < now() - interval '30 days'; return null; end $function$
;

CREATE OR REPLACE FUNCTION public.tc_fr_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' and auth.uid() is not null then
    new.from_user := auth.uid();
    new.from_pseudo := (select pseudo from public.members where user_id = auth.uid());
    if new.from_pseudo is null then raise exception 'Choisis un pseudo avant de demander quelqu''un en ami'; end if;
  end if;
  new.updated_at := now();
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_fr_notify()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rcpt uuid; who text; txt text; s jsonb;
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    rcpt := new.to_user; who := new.from_pseudo; txt := '🤝 veut devenir ton ami sur ReelMate';
  elsif tg_op = 'UPDATE' and new.status = 'accepted' and old.status <> 'accepted' then
    rcpt := new.from_user; who := (select pseudo from public.members where user_id = new.to_user); txt := '🤝 a accepté ta demande d''ami';
  else return null; end if;
  s := public.tc_subs_of(rcpt);
  if jsonb_array_length(s) = 0 then return null; end if;
  perform net.http_post(
    url := 'https://qbbgiqxxfticktbypcxo.supabase.co/functions/v1/tc-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tc-secret', '<SECRET : voir Supabase>'),
    body := jsonb_build_object('table', 'messages', 'subs', s, 'record', jsonb_build_object(
      'to_user', rcpt, 'from_user', 'ami', 'from_pseudo', coalesce(who, 'Un musicien'), 'body', txt)));
  return null;
exception when others then return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_fr_reverse(other uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.friend_requests
                 where from_user = other and to_user = auth.uid());
$function$
;

CREATE OR REPLACE FUNCTION public.tc_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'camille.philippe44@gmail.com'
$function$
;

CREATE OR REPLACE FUNCTION public.tc_is_blocked()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.tc_user_blocked(auth.uid())
$function$
;

CREATE OR REPLACE FUNCTION public.tc_is_member(d uuid, joined_only boolean)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.doc_members where doc_id = d and user_id = auth.uid() and (not joined_only or status = 'joined'));
$function$
;

CREATE OR REPLACE FUNCTION public.tc_is_owner(d uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.shared_docs where id = d and owner = auth.uid());
$function$
;

CREATE OR REPLACE FUNCTION public.tc_member_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  new.pseudo := (select pseudo from public.members where user_id = new.user_id);
  new.invited_by := (select pseudo from public.members where user_id = auth.uid());
  if new.user_id = auth.uid() then new.role := 'owner'; new.status := 'joined'; else new.role := 'member'; new.status := 'invited'; end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_msg_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  new.from_user := auth.uid();
  new.read_at := null;
  new.from_pseudo := (select pseudo from public.members where user_id = auth.uid());
  if new.from_pseudo is null then raise exception 'Choisis un pseudo avant d''écrire'; end if;
  if new.to_user = new.from_user then raise exception 'Impossible de s''écrire à soi-même'; end if;
  if exists (select 1 from public.blocks where user_id = new.to_user and blocked = new.from_user) then
    raise exception 'Ce musicien ne reçoit pas tes messages';
  end if;
  if not public.tc_are_friends(new.from_user, new.to_user) and not public.tc_is_admin()
     and not exists (select 1 from auth.users where id = new.to_user and lower(email) = 'camille.philippe44@gmail.com') then
    raise exception 'Vous devez être amis pour vous écrire : envoie-lui d''abord une demande d''ami';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_notify()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rcpt uuid; s jsonb; d jsonb := '{}'::jsonb; j jsonb := to_jsonb(new);
begin
  if tg_table_name = 'doc_members' then
    if j->>'status' is distinct from 'invited' then return null; end if;
    rcpt := (j->>'user_id')::uuid;
    select jsonb_build_object('title', title, 'kind', kind) into d from public.shared_docs where id = (j->>'doc_id')::uuid;
  else
    rcpt := (j->>'to_user')::uuid;
  end if;
  s := public.tc_subs_of(rcpt);
  if jsonb_array_length(s) = 0 then return null; end if;
  perform net.http_post(
    url := 'https://qbbgiqxxfticktbypcxo.supabase.co/functions/v1/tc-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tc-secret', '<SECRET : voir Supabase>'),
    body := jsonb_build_object('table', tg_table_name, 'record', j, 'subs', s, 'doc', coalesce(d, '{}'::jsonb))
  );
  return null;
exception when others then
  return null;
end $function$
;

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
  if random() < 0.01 then delete from app_pings where day < current_date - 400; end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_prune()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  delete from public.backups b
  where b.user_id = new.user_id
    and b.id not in (select id from public.backups where user_id = new.user_id order by created_at desc limit 10)
    and b.id not in (select distinct on ((created_at at time zone 'Europe/Paris')::date) id
                     from public.backups
                     where user_id = new.user_id and created_at > now() - interval '30 days'
                     order by (created_at at time zone 'Europe/Paris')::date, created_at desc);
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_pseudo_sync()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update public.public_catalogs set pseudo = new.pseudo where user_id = new.user_id;
  update public.shares set from_pseudo = new.pseudo where from_user = new.user_id;
  update public.session_members set pseudo = new.pseudo where user_id = new.user_id;
  update public.doc_members set pseudo = new.pseudo where user_id = new.user_id;
  update public.messages set from_pseudo = new.pseudo where from_user = new.user_id;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_pub_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  new.user_id := auth.uid();
  new.pseudo := (select pseudo from public.members where user_id = auth.uid());
  if new.pseudo is null then raise exception 'Choisis un pseudo avant de rendre ton catalogue visible'; end if;
  new.updated_at := now();
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_push_gone(eps text[])
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  delete from public.push_subs where endpoint = any(eps) and user_id = auth.uid();
$function$
;

CREATE OR REPLACE FUNCTION public.tc_push_test()
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rid bigint;
begin
  if auth.uid() is null then raise exception 'Connecte-toi d''abord'; end if;
  select net.http_post(
    url := 'https://qbbgiqxxfticktbypcxo.supabase.co/functions/v1/tc-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tc-secret', '<SECRET : voir Supabase>'),
    body := jsonb_build_object('table', 'messages', 'subs', public.tc_subs_of(auth.uid()), 'record', jsonb_build_object(
      'to_user', auth.uid(), 'from_user', auth.uid(), 'from_pseudo', 'ReelMate',
      'body', '🔔 Test : si tu vois cette notification, tout fonctionne !'))
  ) into rid;
  return rid;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_push_test_result(rid bigint)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object('status', status_code, 'content', left(content::text, 400), 'error', error_msg)
  from net._http_response where id = rid;
$function$
;

CREATE OR REPLACE FUNCTION public.tc_ses2_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_table_name = 'session_admins' then
    new.pseudo := (select pseudo from public.members where user_id = new.user_id);
  elsif tg_table_name = 'session_rsvp' then
    new.user_id := auth.uid(); new.updated_at := now();
    new.pseudo := (select pseudo from public.members where user_id = auth.uid());
  else
    new.updated_by := (select pseudo from public.members where user_id = auth.uid()); new.updated_at := now();
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_ses_admin(sid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.tc_is_admin()
      or exists (select 1 from public.sessions where id = sid and created_by = auth.uid())
      or exists (select 1 from public.session_admins where session_id = sid and user_id = auth.uid());
$function$
;

CREATE OR REPLACE FUNCTION public.tc_sespost_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  new.user_id := auth.uid();
  new.pseudo := (select pseudo from public.members where user_id = auth.uid());
  if new.pseudo is null then raise exception 'Choisis un pseudo avant d''écrire'; end if;
  if new.announce and not public.tc_ses_admin(new.session_id) then new.announce := false; new.until := null; end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_session_fill()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_table_name = 'sessions' then
    new.created_by := auth.uid();
    new.created_pseudo := (select pseudo from public.members where user_id = auth.uid());
  else
    new.user_id := auth.uid();
    new.pseudo := (select pseudo from public.members where user_id = auth.uid());
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_session_rep(p_id uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update public.sessions set rep = true where id = p_id and auth.uid() is not null;
$function$
;

CREATE OR REPLACE FUNCTION public.tc_share_friends()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.tc_are_friends(auth.uid(), new.to_user) and not public.tc_is_admin() then
    raise exception 'Vous devez être amis pour lui envoyer des morceaux : envoie-lui d''abord une demande d''ami';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_share_from()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  new.from_user := auth.uid();
  new.from_pseudo := (select pseudo from public.members where user_id = auth.uid());
  if new.from_pseudo is null then raise exception 'Choisis un pseudo avant de partager'; end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_stats()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare r jsonb;
begin
  if lower(coalesce(auth.jwt()->>'email', '')) <> 'camille.philippe44@gmail.com' then raise exception 'tc_stats: admin only'; end if;
  select jsonb_build_object(
    'act', (select jsonb_build_object(
        'd1', count(distinct dev_id) filter (where day >= current_date),
        'd7', count(distinct dev_id) filter (where day >= current_date - 6),
        'd30', count(distinct dev_id),
        'u1', count(distinct user_id) filter (where day >= current_date),
        'u7', count(distinct user_id) filter (where day >= current_date - 6),
        'u30', count(distinct user_id))
      from app_pings where day >= current_date - 29),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('d', d, 'n', n, 'u', u) order by d), '[]')
      from (select day d, count(*) n, count(distinct user_id) u from app_pings where day >= current_date - 29 group by day) x),
    'newdev', (select count(*) from (select dev_id from app_pings group by dev_id having min(day) >= current_date - 6) x),
    'acc', (select jsonb_build_object('n', count(*), 'n7', count(*) filter (where created_at >= now() - interval '7 days'),
        'n30', count(*) filter (where created_at >= now() - interval '30 days')) from auth.users),
    'ver', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select app_version k, count(distinct dev_id) n from app_pings where day >= current_date - 6 group by 1) x),
    'dev', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select device k, count(distinct dev_id) n from app_pings where day >= current_date - 29 group by 1) x),
    'space', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select space k, count(distinct dev_id) n from app_pings where day >= current_date - 6 group by 1) x),
    'lang', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select lang k, count(distinct dev_id) n from app_pings where day >= current_date - 29 group by 1) x),
    'inst', (select jsonb_build_object('y', count(distinct dev_id) filter (where installed), 'n', count(distinct dev_id) filter (where installed is not true))
      from app_pings where day >= current_date - 6),
    'uses', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n, 'p', p) order by n desc), '[]')
      from (select key k, sum(value::int) n, count(distinct dev_id) p from app_pings, jsonb_each_text(uses)
            where day >= current_date - 29 group by key order by 2 desc limit 30) x),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('p', p, 't', t, 'v', v, 'dv', dv) order by t desc), '[]')
      from (select * from (select distinct on (a.user_id)
              coalesce((select coalesce(nullif(m.pseudo, ''), nullif(trim(coalesce(m.prenom, '') || ' ' || coalesce(m.nom, '')), '')) from members m where m.user_id = a.user_id limit 1), '?') p,
              a.last_at t, a.app_version v, a.device dv
            from app_pings a where a.user_id is not null and a.day >= current_date - 29
            order by a.user_id, a.last_at desc) y order by t desc limit 40) x),
    'tot', jsonb_build_object(
      'pub', (select count(*) from public_catalogs),
      'msg30', (select count(*) from messages where created_at >= now() - interval '30 days'),
      'sh30', (select count(*) from shares where created_at >= now() - interval '30 days'),
      'ses', (select count(*) from sessions),
      'fb', (select count(*) from feedback where status = 'nouveau'),
      'err7', (select count(*) from app_errors where created_at >= now() - interval '7 days'))
  ) into r;
  return r;
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_subs_of(u uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]'::jsonb)
  from public.push_subs where user_id = u;
$function$
;

CREATE OR REPLACE FUNCTION public.tc_sync_push(p_rev bigint, p_data jsonb, p_dev text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare r bigint;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if p_rev = 0 then
    insert into public.sync_state(user_id, rev, data, dev) values (auth.uid(), 1, p_data, p_dev)
    on conflict (user_id) do nothing returning rev into r;
    return coalesce(r, -1);
  end if;
  update public.sync_state set rev = rev + 1, data = p_data, dev = p_dev, updated_at = now()
  where user_id = auth.uid() and rev = p_rev returning rev into r;
  return coalesce(r, -1);
end $function$
;

CREATE OR REPLACE FUNCTION public.tc_user_blocked(u uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.tc_roles r where r.user_id = u and r.blocked)
$function$
;

-- ======================================================================
-- Déclencheurs
-- ======================================================================

CREATE TRIGGER tc_err_prune AFTER INSERT ON public.app_errors FOR EACH STATEMENT EXECUTE FUNCTION tc_err_prune();

CREATE TRIGGER tc_prune AFTER INSERT ON public.backups FOR EACH ROW EXECUTE FUNCTION tc_prune();

CREATE TRIGGER tc_member_fill BEFORE INSERT ON public.doc_members FOR EACH ROW EXECUTE FUNCTION tc_member_fill();

CREATE TRIGGER tc_notify_inv AFTER INSERT ON public.doc_members FOR EACH ROW EXECUTE FUNCTION tc_notify();

CREATE TRIGGER tc_fr_fill BEFORE INSERT OR UPDATE ON public.friend_requests FOR EACH ROW EXECUTE FUNCTION tc_fr_fill();

CREATE TRIGGER tc_fr_notify AFTER INSERT OR UPDATE ON public.friend_requests FOR EACH ROW EXECUTE FUNCTION tc_fr_notify();

CREATE TRIGGER tc_pseudo_sync AFTER INSERT OR UPDATE OF pseudo ON public.members FOR EACH ROW EXECUTE FUNCTION tc_pseudo_sync();

CREATE TRIGGER tc_msg_fill BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION tc_msg_fill();

CREATE TRIGGER tc_notify_msg AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION tc_notify();

CREATE TRIGGER tc_pub_fill BEFORE INSERT OR UPDATE ON public.public_catalogs FOR EACH ROW EXECUTE FUNCTION tc_pub_fill();

CREATE TRIGGER tc_ses2_fill BEFORE INSERT ON public.session_admins FOR EACH ROW EXECUTE FUNCTION tc_ses2_fill();

CREATE TRIGGER tc_session_member_fill BEFORE INSERT ON public.session_members FOR EACH ROW EXECUTE FUNCTION tc_session_fill();

CREATE TRIGGER tc_sespost_fill BEFORE INSERT ON public.session_posts FOR EACH ROW EXECUTE FUNCTION tc_sespost_fill();

CREATE TRIGGER tc_ses2_fill BEFORE INSERT OR UPDATE ON public.session_rep FOR EACH ROW EXECUTE FUNCTION tc_ses2_fill();

CREATE TRIGGER tc_ses2_fill BEFORE INSERT OR UPDATE ON public.session_rsvp FOR EACH ROW EXECUTE FUNCTION tc_ses2_fill();

CREATE TRIGGER tc_session_fill BEFORE INSERT ON public.sessions FOR EACH ROW EXECUTE FUNCTION tc_session_fill();

CREATE TRIGGER tc_notify_share AFTER INSERT ON public.shares FOR EACH ROW EXECUTE FUNCTION tc_notify();

CREATE TRIGGER tc_share_friends BEFORE INSERT ON public.shares FOR EACH ROW EXECUTE FUNCTION tc_share_friends();

CREATE TRIGGER tc_share_from BEFORE INSERT ON public.shares FOR EACH ROW EXECUTE FUNCTION tc_share_from();

-- ======================================================================
-- Droits des rôles de l'API
-- ======================================================================

grant INSERT, REFERENCES, TRIGGER, TRUNCATE on public.app_errors to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.app_errors to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.app_pings to anon;

grant REFERENCES, TRIGGER, TRUNCATE on public.app_pings to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.backups to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.backups to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.blocks to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.blocks to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.doc_members to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.doc_members to authenticated;

grant INSERT, REFERENCES, TRIGGER, TRUNCATE on public.feedback to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.feedback to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.friend_requests to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.friend_requests to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.members to anon;

grant INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.members to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.messages to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.messages to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.public_catalogs to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.public_catalogs to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.push_subs to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.push_subs to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.session_admins to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.session_admins to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.session_members to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.session_members to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.session_posts to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.session_posts to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.session_rep to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.session_rep to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.session_rsvp to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.session_rsvp to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.sessions to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.sessions to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.shared_docs to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.shared_docs to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.shares to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE on public.shares to authenticated;

grant REFERENCES, TRIGGER, TRUNCATE on public.sync_state to anon;

grant INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.sync_state to authenticated;

grant REFERENCES, SELECT, TRIGGER, TRUNCATE on public.tc_roles to anon;

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.tc_roles to authenticated;

-- ============================================================================
-- L'Atelier IA V2.1 — Schema Supabase complet & securise (NON DESTRUCTIF : aucune table ni donnee supprimee)
-- A copier-coller tel quel dans : Supabase > SQL Editor > New query > Run
-- ============================================================================
-- Les droits administrateur sont geres dans public.profiles (role = 'admin'),
-- jamais dans une variable publique cote navigateur.
-- Apres avoir cree ton compte sur le site, passe-le en admin avec :
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'TON_EMAIL_ICI');
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Table des profils & roles (creator | admin)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Créateur',
  role text not null default 'creator' check (role in ('creator', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists banned boolean not null default false;
alter table public.profiles add column if not exists banned_reason text;

-- Creation automatique du profil 'creator' lors de chaque inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1), 'Créateur'),
    'creator'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Fonction securisee qui verifie si l'utilisateur connecte est admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Fonction securisee : l'utilisateur connecte est-il bloque par la moderation ?
create or replace function public.is_banned()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and banned = true
  );
$$;

-- 2. Table des creations (8 categories, slug SEO, profil createur, carte transparence JSONB, 5 criteres + want_more)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(trim(title)) between 2 and 120),
  category text not null check (category in (
    'jeux-video', 'livres', 'images', 'musiques',
    'applications', 'videos', 'creations-3d', 'jeux-de-societe'
  )),
  pitch text not null check (char_length(trim(pitch)) between 10 and 280),
  description text not null default '' check (char_length(description) <= 4000),
  ai_tools text[] not null default '{}',
  creator_name text not null default 'Créateur' check (char_length(trim(creator_name)) between 1 and 80),
  creator_slug text not null default 'createur',
  creator_id uuid references auth.users(id) on delete set null,
  identity jsonb not null default '{
    "concept": "Humain",
    "production": "Générée avec l''IA",
    "graphics": "Générés avec l''IA",
    "art_direction": "Humaine",
    "testing": "Humains",
    "pricing": "Gratuit"
  }'::jsonb,
  cover_url text,
  cover_variant text,
  audio_url text,
  project_url text not null default '',
  featured boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  votes_originality integer not null default 0 check (votes_originality >= 0),
  votes_execution integer not null default 0 check (votes_execution >= 0),
  votes_favorite integer not null default 0 check (votes_favorite >= 0),
  votes_potential integer not null default 0 check (votes_potential >= 0),
  votes_technical integer not null default 0 check (votes_technical >= 0),
  want_more_count integer not null default 0 check (want_more_count >= 0),
  created_at timestamptz not null default now()
);

-- Mise a niveau non destructive d'une base existante (ajoute seulement les colonnes manquantes)
alter table public.projects add column if not exists slug text;
alter table public.projects add column if not exists creator_slug text not null default 'createur';
alter table public.projects add column if not exists identity jsonb not null default '{}'::jsonb;
alter table public.projects add column if not exists votes_originality integer not null default 0;
alter table public.projects add column if not exists votes_execution integer not null default 0;
alter table public.projects add column if not exists votes_favorite integer not null default 0;
alter table public.projects add column if not exists votes_potential integer not null default 0;
alter table public.projects add column if not exists votes_technical integer not null default 0;
alter table public.projects add column if not exists want_more_count integer not null default 0;
alter table public.projects add column if not exists video_url text;
create unique index if not exists idx_projects_slug_unique on public.projects (slug);

create index if not exists idx_projects_status_created on public.projects (status, created_at desc);
create index if not exists idx_projects_category on public.projects (category);
create index if not exists idx_projects_slug on public.projects (slug);
create index if not exists idx_projects_creator_slug on public.projects (creator_slug);

-- 3. Trigger anti-spam IA : limite a 3 soumissions par 24h par utilisateur (admin exempte)
create or replace function public.enforce_daily_project_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  daily_count integer;
begin
  if public.is_admin() or new.creator_id is null then
    return new;
  end if;

  select count(*) into daily_count
  from public.projects
  where creator_id = new.creator_id
    and created_at >= now() - interval '24 hours';

  if daily_count >= 3 then
    raise exception 'Limite atteinte : 3 soumissions maximum par tranche de 24 heures.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_daily_project_limit on public.projects;
create trigger trg_enforce_daily_project_limit
  before insert on public.projects
  for each row
  execute function public.enforce_daily_project_limit();

-- 4. Table anti-double vote (verrouillee par RLS : ecriture uniquement via RPC serveur)
create table if not exists public.project_votes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  voter_id text not null check (char_length(trim(voter_id)) between 4 and 180),
  vote_type text not null check (vote_type in (
    'originality', 'execution', 'favorite', 'potential', 'technical', 'want_more'
  )),
  created_at timestamptz not null default now(),
  unique (project_id, voter_id, vote_type)
);

create index if not exists idx_project_votes_project on public.project_votes (project_id);

-- 5. RPC securisee appelee par /api/vote (bloque les doubles votes de maniere atomique)
create or replace function public.cast_project_vote(
  p_project_id uuid,
  p_voter_id text,
  p_vote_type text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_id uuid;
  counts_json jsonb;
begin
  if p_vote_type not in ('originality', 'execution', 'favorite', 'potential', 'technical', 'want_more') then
    raise exception 'Type de vote invalide';
  end if;

  if not exists (
    select 1 from public.projects where id = p_project_id and status = 'approved'
  ) then
    raise exception 'Projet introuvable ou non publie';
  end if;

  insert into public.project_votes (project_id, voter_id, vote_type)
  values (p_project_id, p_voter_id, p_vote_type)
  on conflict (project_id, voter_id, vote_type) do nothing
  returning id into inserted_id;

  if inserted_id is null then
    select jsonb_build_object(
      'votes_originality', votes_originality,
      'votes_execution', votes_execution,
      'votes_favorite', votes_favorite,
      'votes_potential', votes_potential,
      'votes_technical', votes_technical,
      'want_more_count', want_more_count
    ) into counts_json
    from public.projects
    where id = p_project_id;

    return jsonb_build_object('alreadyVoted', true, 'counts', counts_json);
  end if;

  update public.projects
  set
    votes_originality = case when p_vote_type = 'originality' then votes_originality + 1 else votes_originality end,
    votes_execution   = case when p_vote_type = 'execution'   then votes_execution + 1   else votes_execution end,
    votes_favorite    = case when p_vote_type = 'favorite'    then votes_favorite + 1    else votes_favorite end,
    votes_potential   = case when p_vote_type = 'potential'   then votes_potential + 1   else votes_potential end,
    votes_technical   = case when p_vote_type = 'technical'   then votes_technical + 1   else votes_technical end,
    want_more_count   = case when p_vote_type = 'want_more'   then want_more_count + 1   else want_more_count end
  where id = p_project_id
  returning jsonb_build_object(
    'votes_originality', votes_originality,
    'votes_execution', votes_execution,
    'votes_favorite', votes_favorite,
    'votes_potential', votes_potential,
    'votes_technical', votes_technical,
    'want_more_count', want_more_count
  ) into counts_json;

  return jsonb_build_object('alreadyVoted', false, 'counts', counts_json);
end;
$$;

revoke all on function public.cast_project_vote(uuid, text, text) from public;
grant execute on function public.cast_project_vote(uuid, text, text) to service_role;

-- 5b. RPC toggle : cocher / decocher un vote (appelee par /api/vote)
create or replace function public.toggle_project_vote(
  p_project_id uuid,
  p_voter_id text,
  p_vote_type text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  removed_count integer := 0;
  inserted_id uuid;
  delta integer := 0;
  is_voted boolean;
  counts_json jsonb;
begin
  if p_vote_type not in ('originality', 'execution', 'favorite', 'potential', 'technical', 'want_more') then
    raise exception 'Type de vote invalide';
  end if;

  if not exists (
    select 1 from public.projects where id = p_project_id and status = 'approved'
  ) then
    raise exception 'Projet introuvable ou non publie';
  end if;

  delete from public.project_votes
  where project_id = p_project_id and voter_id = p_voter_id and vote_type = p_vote_type;
  get diagnostics removed_count = row_count;

  if removed_count > 0 then
    delta := -1;
    is_voted := false;
  else
    insert into public.project_votes (project_id, voter_id, vote_type)
    values (p_project_id, p_voter_id, p_vote_type)
    on conflict (project_id, voter_id, vote_type) do nothing
    returning id into inserted_id;
    is_voted := true;
    if inserted_id is not null then
      delta := 1;
    end if;
  end if;

  update public.projects
  set
    votes_originality = case when p_vote_type = 'originality' then greatest(0, votes_originality + delta) else votes_originality end,
    votes_execution   = case when p_vote_type = 'execution'   then greatest(0, votes_execution + delta)   else votes_execution end,
    votes_favorite    = case when p_vote_type = 'favorite'    then greatest(0, votes_favorite + delta)    else votes_favorite end,
    votes_potential   = case when p_vote_type = 'potential'   then greatest(0, votes_potential + delta)   else votes_potential end,
    votes_technical   = case when p_vote_type = 'technical'   then greatest(0, votes_technical + delta)   else votes_technical end,
    want_more_count   = case when p_vote_type = 'want_more'   then greatest(0, want_more_count + delta)   else want_more_count end
  where id = p_project_id
  returning jsonb_build_object(
    'votes_originality', votes_originality,
    'votes_execution', votes_execution,
    'votes_favorite', votes_favorite,
    'votes_potential', votes_potential,
    'votes_technical', votes_technical,
    'want_more_count', want_more_count
  ) into counts_json;

  return jsonb_build_object('voted', is_voted, 'counts', counts_json);
end;
$$;

revoke all on function public.toggle_project_vote(uuid, text, text) from public, anon, authenticated;
grant execute on function public.toggle_project_vote(uuid, text, text) to service_role;

-- 6. Table des commentaires (mode invite + createurs)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_name text not null default 'Invité' check (char_length(trim(author_name)) between 1 and 60),
  content text not null check (char_length(trim(content)) between 2 and 1000),
  created_at timestamptz not null default now()
);

alter table public.comments add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists idx_comments_project_created on public.comments (project_id, created_at desc);

-- 7. Table des signalements (moderation)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  reason text not null check (char_length(trim(reason)) between 2 and 120),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_status_created on public.reports (status, created_at desc);

-- 8. Securite Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_votes enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;

-- Profiles policies : chacun lit son propre profil, impossible de s'auto-promouvoir admin
drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_self_no_role_change" on public.profiles;
create policy "profiles_update_self_no_role_change"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and banned = (select p.banned from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update to authenticated
  using (public.is_admin() and role <> 'admin')
  with check (public.is_admin() and role <> 'admin');

-- Projects policies
drop policy if exists "projects_select_public_or_owner_or_admin" on public.projects;
create policy "projects_select_public_or_owner_or_admin"
  on public.projects for select
  using (status = 'approved' or auth.uid() = creator_id or public.is_admin());

drop policy if exists "projects_insert_authenticated_pending" on public.projects;
create policy "projects_insert_authenticated_pending"
  on public.projects for insert to authenticated
  with check (
    auth.uid() = creator_id
    and status = 'pending'
    and featured = false
    and not public.is_banned()
  );

drop policy if exists "projects_update_admin_only" on public.projects;
drop policy if exists "projects_update_owner_or_admin" on public.projects;
create policy "projects_update_owner_or_admin"
  on public.projects for update to authenticated
  using ((auth.uid() = creator_id and not public.is_banned()) or public.is_admin())
  with check ((auth.uid() = creator_id and not public.is_banned()) or public.is_admin());

drop policy if exists "projects_delete_admin_only" on public.projects;
drop policy if exists "projects_delete_owner_or_admin" on public.projects;
create policy "projects_delete_owner_or_admin"
  on public.projects for delete to authenticated
  using (auth.uid() = creator_id or public.is_admin());

create or replace function public.prevent_creator_admin_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Mises a jour systeme (votes via toggle_project_vote / service_role, SQL Editor) : autorisees
  if auth.uid() is null
     or coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;

  -- Pour tout appel client (createurs ET admins), les compteurs de votes sont verrouilles cote serveur
  new.votes_originality := old.votes_originality;
  new.votes_execution := old.votes_execution;
  new.votes_favorite := old.votes_favorite;
  new.votes_potential := old.votes_potential;
  new.votes_technical := old.votes_technical;
  new.want_more_count := old.want_more_count;

  -- Un admin peut modifier le contenu / statut / featured sans repasser en validation
  if public.is_admin() then
    return new;
  end if;

  -- Aucun champ de contenu modifie : on conserve le statut actuel
  if new.title is not distinct from old.title
     and new.slug is not distinct from old.slug
     and new.pitch is not distinct from old.pitch
     and new.description is not distinct from old.description
     and new.category is not distinct from old.category
     and new.ai_tools is not distinct from old.ai_tools
     and new.cover_url is not distinct from old.cover_url
     and new.cover_variant is not distinct from old.cover_variant
     and new.audio_url is not distinct from old.audio_url
     and new.video_url is not distinct from old.video_url
     and new.project_url is not distinct from old.project_url
     and new.identity is not distinct from old.identity
     and new.creator_name is not distinct from old.creator_name
     and new.creator_slug is not distinct from old.creator_slug then
    new.status := old.status;
    new.featured := old.featured;
    new.creator_id := old.creator_id;
    return new;
  end if;

  -- Un createur (non admin) a modifie le contenu : retour en validation
  new.status := 'pending';
  new.featured := false;
  new.creator_id := old.creator_id;
  return new;
end;
$$;

drop trigger if exists trg_prevent_creator_admin_fields on public.projects;
create trigger trg_prevent_creator_admin_fields
  before update on public.projects
  for each row execute function public.prevent_creator_admin_fields();

-- Charte tout public : blocage automatique des commentaires
create or replace function public.enforce_comment_charter()
returns trigger language plpgsql set search_path = public as $$
declare
  txt text;
begin
  txt := lower(coalesce(new.author_name, '') || ' ' || coalesce(new.content, ''));
  txt := translate(txt, 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœ', 'aaaaaaceeeeiiiinooooouuuuyyo');
  txt := regexp_replace(txt, '[^a-z0-9]+', ' ', 'g');
  txt := regexp_replace(txt, '([a-z])\1{2,}', '\1', 'g');
  if txt ~* '\y(connard(e|s|es)?|conn?asses?|encule(e|s|es)?|enculer|putains?|putes?|salopes?|salauds?|merdes?|bordel|fils de pute|fdp|niqu(e|er|ez|es)|ntm|batard(e|s|es)?|pds?|pedes?|tapettes?|gouines?|trisos?|trisomiques?|debiles?|cretin(e|s|es)?|ta gueule|tg|branleur(s|se)?|branler|branlette|couilles?|bites?|chattes?|nichons?|abruti(e|s|es)?|enfoire(e|s|es)?|fuck(ing|er|ers|ed|s)?|motherfuckers?|shit(ty|s)?|bitch(es)?|assholes?|cunts?|dick(s|head)?|pussy|whores?|sluts?|porno(s|graphique|graphie)?|porn|sexes?|sexuel(le|s|les)?|xxx|hentai|nudes?|onlyfans|fellations?|sodomie|sodomiser|viol(s|er|e|ee)?|violeurs?|pedophiles?|pedophilie|inceste|nazis?|hitler|bougnoules?|negros?|negres?|youpins?|zizi(s)?|zob(s)?|zoub(s)?|teub(s)?|kekette(s)?|penis|vagin(s)?|clito(s)?|clitoris|cul(s)?|trouduc(s)?|trou du cul|fion(s)?|anus|sein(s)?|teton(s)?|sperme|baise(s|r|e|es|ee|ees|z)?|suce(s|r|z|use|uses)?|suceur(s)?|masturb[a-z]*|orgasme(s)?|chier|chiotte(s)?|caca(s)?|pipi(s)?|petasse(s)?|pouffiasse(s)?|poufiasse(s)?|garce(s)?|con(s|ne|nes)?|bouffon(s|ne|nes)?|ordure(s)?|raclure(s)?|fumier(s)?|baltringue(s)?|va te faire( foutre| enculer| voir)?|allez vous faire( foutre| enculer| voir)?|foutre|sale (arabe|noir|juif|blanc)(e|s|es)?|va (te )?mourir|suicide toi|tue toi|je vais te tuer|terroristes?|attentats?)\y' then
    raise exception 'Commentaire bloqué : merci de respecter la charte tout public (aucune grossièreté, contenu sexuel, haineux ou violent).';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_comment_charter on public.comments;
create trigger trg_enforce_comment_charter
  before insert or update on public.comments
  for each row execute function public.enforce_comment_charter();

-- Project votes : aucune politique publique (acces exclusif via service_role / /api/vote)

-- Comments policies
drop policy if exists "comments_select_approved" on public.comments;
create policy "comments_select_approved"
  on public.comments for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and (p.status = 'approved' or public.is_admin())
    )
  );

drop policy if exists "comments_insert_guest" on public.comments;
create policy "comments_insert_guest"
  on public.comments for insert to anon, authenticated
  with check (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.status = 'approved'
    )
    and not public.is_banned()
    and (
      (auth.uid() is null and user_id is null)
      or (auth.uid() is not null and (user_id is null or user_id = auth.uid()))
    )
  );

drop policy if exists "comments_delete_admin_only" on public.comments;
drop policy if exists "comments_delete_admin_or_owner" on public.comments;
create policy "comments_delete_admin_or_owner"
  on public.comments for delete to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.creator_id = auth.uid()
    )
  );

-- Reports policies
drop policy if exists "reports_insert_public" on public.reports;
create policy "reports_insert_public"
  on public.reports for insert to anon, authenticated
  with check (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.status = 'approved'
    )
  );

drop policy if exists "reports_select_admin_only" on public.reports;
create policy "reports_select_admin_only"
  on public.reports for select to authenticated
  using (public.is_admin());

drop policy if exists "reports_update_admin_only" on public.reports;
create policy "reports_update_admin_only"
  on public.reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 8b. Droits Postgres (GRANT) necessaires aux nouveaux projets Supabase
grant usage on schema public to anon, authenticated;
grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;
grant select, insert on public.comments to anon, authenticated;
grant delete on public.comments to authenticated;
grant insert on public.reports to anon, authenticated;
grant select, update, delete on public.reports to authenticated;
grant select, update on public.profiles to authenticated;

-- 9. Bucket Storage 'media' pour les couvertures et extraits audio MP3
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true, 52428800,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif',
        'video/mp4', 'video/webm', 'video/quicktime',
        'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg']
)
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "media_authenticated_upload" on storage.objects;
create policy "media_authenticated_upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media');

drop policy if exists "media_authenticated_update" on storage.objects;
create policy "media_authenticated_update"
  on storage.objects for update to authenticated
  using (bucket_id = 'media' and owner = auth.uid())
  with check (bucket_id = 'media');

drop policy if exists "media_authenticated_delete_own" on storage.objects;
create policy "media_authenticated_delete_own"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and owner = auth.uid());

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- 10. (Optionnel) Pre-remplir avec les 4 creations STRALYKO (compteurs honnetement a 0)
insert into public.projects (
  id, slug, title, category, pitch, description, ai_tools,
  creator_name, creator_slug, identity,
  cover_url, cover_variant, audio_url, project_url, featured, status
) values
(
  '11111111-1111-4111-8111-111111111101',
  'projet-ferraille',
  'Projet Ferraille v0.7.10',
  'jeux-video',
  'Un monde ouvert en 3D entre désert, ville et fête foraine complète avec un petit train sur rails et 4 gares jouables.',
  'Créé en duo père-fils avec l''aide de l''IA : explore un grand territoire en voiture ou à pied, récupère de la ferraille, découvre la fête foraine illuminée (Grande Roue, Bateau Pirate, chapiteau de cirque, mini-jeux à tickets) et monte à bord du petit train qui fait toute la boucle sur 4 gares.',
  array['Grok', 'Three.js', 'WebGL', 'HTML5'],
  'STRALYKO',
  'stralyko',
  '{"concept":"Imaginé par un duo père-fils","production":"Générée avec l''IA (pilotage humain)","graphics":"Générés avec l''IA (Three.js / WebGL)","art_direction":"Humaine","testing":"Humains (en famille à la manette)","pricing":"Gratuit"}'::jsonb,
  '/demos/ferraille-train.png',
  'ferraille',
  null,
  '',
  true,
  'approved'
),
(
  '11111111-1111-4111-8111-111111111102',
  'creation-musicale-ia',
  'Création musicale IA (3 min)',
  'musiques',
  'Un morceau original de 3 minutes généré par IA, directement écoutable en un clic pour recueillir vos avis.',
  'Premier morceau publié sur L''Atelier IA ! Lance la lecture directement depuis la carte ou cette fiche pour écouter l''ambiance complète, puis partage en commentaire ce que t''évoquent le rythme et la mélodie.',
  array['IA Audio', 'Mastering IA'],
  'STRALYKO',
  'stralyko',
  '{"concept":"Direction & intention humaines","production":"Générée avec l''IA","graphics":"Visuel généré par code","art_direction":"Humaine","testing":"Écoute & sélection humaines","pricing":"Gratuit"}'::jsonb,
  null,
  'music-stralyko',
  '/demos/morceau-stralyko.mp3',
  '',
  true,
  'approved'
),
(
  '11111111-1111-4111-8111-111111111103',
  'lumo-les-ames-egarees',
  'Lumo — Les Âmes égarées',
  'jeux-video',
  'Un jeu d''aventure tout doux façon pâte à modeler, imaginé en duo père-fils : héros, pouvoirs et créatures fantastiques.',
  'Né d''une imagination débordante et concrétisé grâce à l''IA : chaque personnage, attaque et décor suit une direction artistique « jouet en argile » colorée et bienveillante, jouable à la manette en famille.',
  array['Grok', 'Génération 2D/3D IA', 'WebGL'],
  'STRALYKO',
  'stralyko',
  '{"concept":"Imaginé en duo père-fils (STRALYKO)","production":"Générée avec l''IA","graphics":"Générés avec l''IA (style pâte à modeler)","art_direction":"Humaine","testing":"Humains (en famille à la manette)","pricing":"Gratuit"}'::jsonb,
  null,
  'lumo',
  null,
  '',
  true,
  'approved'
),
(
  '11111111-1111-4111-8111-111111111104',
  'boum-ville-3d',
  'BOUM VILLE 3D',
  'jeux-video',
  'Un bac à sable 3D nerveux où l''on construit, explore et déclenche des réactions en chaîne explosives en toute liberté.',
  'Un terrain de jeu 3D pensé pour le plaisir immédiat à la manette : physique fun, destructions spectaculaires et sessions rapides entre amis ou en famille.',
  array['Grok', 'Three.js', 'Physique 3D'],
  'STRALYKO',
  'stralyko',
  '{"concept":"Humain (STRALYKO)","production":"Générée avec l''IA","graphics":"Générés avec l''IA (3D WebGL)","art_direction":"Humaine","testing":"Humains","pricing":"Gratuit"}'::jsonb,
  null,
  'boumville',
  null,
  '',
  false,
  'approved'
)
on conflict (id) do nothing;

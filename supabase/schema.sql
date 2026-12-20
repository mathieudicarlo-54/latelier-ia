-- ============================================================================
-- L'Atelier IA V2 (latelieria.app) — Schema Supabase complet
-- A copier-coller tel quel dans : Supabase > SQL Editor > New query > Run
-- ============================================================================
-- IMPORTANT : Remplace 'ton-email@exemple.com' ci-dessous par TON adresse email
-- (la meme que dans NEXT_PUBLIC_ADMIN_EMAIL sur Vercel) avant de cliquer sur Run.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Fonction qui reconnait l'administrateur (toi) cote base de donnees
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ton-email@exemple.com');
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
  project_url text,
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

-- 4. Table anti-faux-votes (contrainte unique par projet + voter_id + critere)
create table if not exists public.project_votes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  voter_id text not null check (char_length(trim(voter_id)) between 4 and 120),
  vote_type text not null check (vote_type in (
    'originality', 'execution', 'favorite', 'potential', 'technical', 'want_more'
  )),
  created_at timestamptz not null default now(),
  unique (project_id, voter_id, vote_type)
);

create index if not exists idx_project_votes_project on public.project_votes (project_id);

-- 5. RPC securisee pour voter / retirer son vote sur un critere ou "Je veux voir la suite"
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
  existing_id uuid;
  delta integer;
  result jsonb;
begin
  if p_vote_type not in ('originality', 'execution', 'favorite', 'potential', 'technical', 'want_more') then
    raise exception 'Type de vote invalide';
  end if;

  if not exists (
    select 1 from public.projects where id = p_project_id and status = 'approved'
  ) then
    raise exception 'Projet introuvable ou non publie';
  end if;

  select id into existing_id
  from public.project_votes
  where project_id = p_project_id
    and voter_id = p_voter_id
    and vote_type = p_vote_type;

  if existing_id is not null then
    delete from public.project_votes where id = existing_id;
    delta := -1;
  else
    insert into public.project_votes (project_id, voter_id, vote_type)
    values (p_project_id, p_voter_id, p_vote_type);
    delta := 1;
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
  ) into result;

  return result;
end;
$$;

grant execute on function public.cast_project_vote(uuid, text, text) to anon, authenticated;

-- 6. Table des commentaires (mode invite + createurs)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_name text not null default 'Invité' check (char_length(trim(author_name)) between 1 and 60),
  content text not null check (char_length(trim(content)) between 2 and 1000),
  created_at timestamptz not null default now()
);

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
alter table public.projects enable row level security;
alter table public.project_votes enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;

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
  );

drop policy if exists "projects_update_admin_only" on public.projects;
create policy "projects_update_admin_only"
  on public.projects for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "projects_delete_admin_only" on public.projects;
create policy "projects_delete_admin_only"
  on public.projects for delete to authenticated
  using (public.is_admin());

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
  );

drop policy if exists "comments_delete_admin_only" on public.comments;
create policy "comments_delete_admin_only"
  on public.comments for delete to authenticated
  using (public.is_admin());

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

-- 9. Bucket Storage 'media' pour les couvertures et extraits audio MP3
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "media_authenticated_upload" on storage.objects;
create policy "media_authenticated_upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media');

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- 10. (Optionnel) Pre-remplir L'Atelier IA avec tes 4 vraies creations (tous compteurs honnetement a 0)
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
  'STRALYKO (Mathieu & Victor)',
  'stralyko',
  '{"concept":"Imaginé par un père et son fils","production":"Générée avec l''IA (pilotage humain)","graphics":"Générés avec l''IA (Three.js / WebGL)","art_direction":"Humaine","testing":"Humains (en famille à la manette)","pricing":"Gratuit"}'::jsonb,
  '/demos/ferraille-train.png',
  'ferraille',
  null,
  'https://latelieria.app/creation/projet-ferraille',
  true,
  'approved'
),
(
  '11111111-1111-4111-8111-111111111102',
  'creation-musicale-ia',
  'Création musicale IA (3 min)',
  'musiques',
  'Un morceau original de 3 minutes généré par IA, directement écoutable en un clic pour recueillir vos avis.',
  'Premier morceau publié sur L''Atelier IA ! Lance la lecture directement depuis la carte ou cette fiche pour écouter l''ambiance complète, puis dis-moi en commentaire ce que t''évoquent le rythme et la mélodie.',
  array['IA Audio', 'Mastering IA'],
  'STRALYKO (Mathieu)',
  'stralyko',
  '{"concept":"Direction & intention humaines","production":"Générée avec l''IA","graphics":"Visuel généré par code","art_direction":"Humaine","testing":"Écoute & sélection humaines","pricing":"Gratuit"}'::jsonb,
  null,
  'music-mathieu',
  '/demos/morceau-mathieu.mp3',
  'https://latelieria.app/creation/creation-musicale-ia',
  true,
  'approved'
),
(
  '11111111-1111-4111-8111-111111111103',
  'lumo-les-ames-egarees',
  'Lumo — Les Âmes égarées',
  'jeux-video',
  'Un jeu d''aventure tout doux façon pâte à modeler, imaginé avec Victor (7 ans) : héros, pouvoirs et créatures validés par lui.',
  'Né des idées d''un enfant de 7 ans et concrétisé grâce à l''IA : chaque personnage, attaque et décor suit une direction artistique « jouet en argile » colorée et bienveillante, jouable à la manette en famille.',
  array['Grok', 'Génération 2D/3D IA', 'WebGL'],
  'STRALYKO (Mathieu & Victor)',
  'stralyko',
  '{"concept":"Imaginé par Victor (7 ans) & Mathieu","production":"Générée avec l''IA","graphics":"Générés avec l''IA (style pâte à modeler)","art_direction":"Humaine (validée par Victor)","testing":"Humains (en famille à la manette)","pricing":"Gratuit"}'::jsonb,
  null,
  'lumo',
  null,
  'https://latelieria.app/creation/lumo-les-ames-egarees',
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
  'STRALYKO (Mathieu)',
  'stralyko',
  '{"concept":"Humain (STRALYKO)","production":"Générée avec l''IA","graphics":"Générés avec l''IA (3D WebGL)","art_direction":"Humaine","testing":"Humains","pricing":"Gratuit"}'::jsonb,
  null,
  'boumville',
  null,
  'https://latelieria.app/creation/boum-ville-3d',
  false,
  'approved'
)
on conflict (id) do nothing;

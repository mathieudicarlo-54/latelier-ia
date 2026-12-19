-- ============================================================================
-- L'Atelier IA (latelieria.app) — Schema Supabase complet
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

-- 2. Table des creations (projets)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 120),
  category text not null check (category in ('jeux', 'livres', 'images', 'musique', 'applis')),
  pitch text not null check (char_length(trim(pitch)) between 10 and 280),
  description text not null default '' check (char_length(description) <= 4000),
  ai_tools text[] not null default '{}',
  creator_name text not null default 'Créateur' check (char_length(trim(creator_name)) between 1 and 80),
  creator_id uuid references auth.users(id) on delete set null,
  cover_url text,
  cover_variant text,
  audio_url text,
  project_url text,
  is_example boolean not null default false,
  featured boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  votes integer not null default 0 check (votes >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_projects_status_created on public.projects (status, created_at desc);
create index if not exists idx_projects_category on public.projects (category);
create index if not exists idx_projects_votes on public.projects (votes desc);

-- 3. Table des commentaires (mode invite + createurs)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_name text not null default 'Invité' check (char_length(trim(author_name)) between 1 and 60),
  content text not null check (char_length(trim(content)) between 2 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_project_created on public.comments (project_id, created_at desc);

-- 4. Fonction RPC securisee pour voter "+1 / -1 Bonne idee" sans compte
create or replace function public.increment_vote(p_project_id uuid, p_delta integer default 1)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  safe_delta integer;
  new_votes integer;
begin
  if p_delta >= 1 then
    safe_delta := 1;
  elsif p_delta <= -1 then
    safe_delta := -1;
  else
    safe_delta := 0;
  end if;

  update public.projects
  set votes = greatest(0, votes + safe_delta)
  where id = p_project_id
    and status = 'approved'
  returning votes into new_votes;

  return coalesce(new_votes, 0);
end;
$$;

grant execute on function public.increment_vote(uuid, integer) to anon, authenticated;

-- 5. Securite Row Level Security (RLS)
alter table public.projects enable row level security;
alter table public.comments enable row level security;

-- Lecture publique des projets approuves (le createur voit aussi ses propres soumissions, et l'admin voit tout)
drop policy if exists "projects_select_public_or_owner_or_admin" on public.projects;
create policy "projects_select_public_or_owner_or_admin"
  on public.projects
  for select
  using (
    status = 'approved'
    or auth.uid() = creator_id
    or public.is_admin()
  );

-- Soumission reservee aux comptes connectes, toujours en statut 'pending'
drop policy if exists "projects_insert_authenticated_pending" on public.projects;
create policy "projects_insert_authenticated_pending"
  on public.projects
  for insert
  to authenticated
  with check (
    auth.uid() = creator_id
    and status = 'pending'
    and featured = false
    and votes = 0
  );

-- Modification (validation, coup de coeur, refus) reservee a l'admin
drop policy if exists "projects_update_admin_only" on public.projects;
create policy "projects_update_admin_only"
  on public.projects
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Suppression reservee a l'admin
drop policy if exists "projects_delete_admin_only" on public.projects;
create policy "projects_delete_admin_only"
  on public.projects
  for delete
  to authenticated
  using (public.is_admin());

-- Commentaires lisibles sur les projets approuves (ou par l'admin)
drop policy if exists "comments_select_approved" on public.comments;
create policy "comments_select_approved"
  on public.comments
  for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id
        and (p.status = 'approved' or public.is_admin())
    )
  );

-- Commentaires ouverts en mode invite (anon + authenticated) sur les projets approuves
drop policy if exists "comments_insert_guest" on public.comments;
create policy "comments_insert_guest"
  on public.comments
  for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.projects p
      where p.id = project_id
        and p.status = 'approved'
    )
  );

-- Suppression d'un commentaire reservee a l'admin
drop policy if exists "comments_delete_admin_only" on public.comments;
create policy "comments_delete_admin_only"
  on public.comments
  for delete
  to authenticated
  using (public.is_admin());

-- 6. Bucket Storage 'media' pour les couvertures et extraits audio MP3
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read"
  on storage.objects
  for select
  using (bucket_id = 'media');

drop policy if exists "media_authenticated_upload" on storage.objects;
create policy "media_authenticated_upload"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'media');

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- 7. (Optionnel) Pre-remplir L'Atelier IA avec tes premieres creations + 3 exemples
insert into public.projects (
  id, title, category, pitch, description, ai_tools, creator_name,
  cover_url, cover_variant, audio_url, project_url, is_example, featured, status, votes
) values
(
  '11111111-1111-4111-8111-111111111101',
  'Projet Ferraille v0.7.10',
  'jeux',
  'Un monde ouvert en 3D entre désert, ville et fête foraine complète avec un petit train sur rails et 4 gares jouables.',
  'Créé en duo père-fils avec l''aide de l''IA : explore un grand territoire en voiture ou à pied, récupère de la ferraille, découvre la fête foraine illuminée (Grande Roue, Bateau Pirate, chapiteau de cirque, mini-jeux à tickets) et monte à bord du petit train qui fait toute la boucle sur 4 gares.',
  array['Grok', 'Three.js', 'WebGL', 'HTML5'],
  'Mathieu & Victor',
  '/demos/ferraille-train.png',
  'ferraille',
  null,
  'https://latelieria.app/#ferraille',
  false,
  true,
  'approved',
  42
),
(
  '11111111-1111-4111-8111-111111111102',
  'Création musicale IA (3 min)',
  'musique',
  'Un morceau original de 3 minutes généré par IA, directement écoutable en un clic pour recueillir vos avis.',
  'Premier morceau publié sur L''Atelier IA ! Lance la lecture directement depuis la carte ou cette fiche pour écouter l''ambiance complète, puis dis-moi en commentaire ce que t''évoque le rythme et la mélodie.',
  array['IA Audio', 'Mastering IA'],
  'Mathieu',
  null,
  'music-mathieu',
  '/demos/morceau-mathieu.mp3',
  'https://latelieria.app/#musique-mathieu',
  false,
  true,
  'approved',
  31
),
(
  '11111111-1111-4111-8111-111111111103',
  'Lumo — Les Âmes égarées',
  'jeux',
  'Un jeu d''aventure tout doux façon pâte à modeler, imaginé avec Victor (7 ans) : héros, pouvoirs et créatures validés par lui.',
  'Né des idées d''un enfant de 7 ans et concrétisé grâce à l''IA : chaque personnage, attaque et décor suit une direction artistique « jouet en argile » colorée et bienveillante, jouable à la manette en famille.',
  array['Grok', 'Génération 2D/3D IA', 'WebGL'],
  'Mathieu & Victor',
  null,
  'lumo',
  null,
  'https://latelieria.app/#lumo',
  false,
  true,
  'approved',
  38
),
(
  '11111111-1111-4111-8111-111111111104',
  'BOUM VILLE 3D',
  'jeux',
  'Un bac à sable 3D nerveux où l''on construit, explore et déclenche des réactions en chaîne explosives en toute liberté.',
  'Un terrain de jeu 3D pensé pour le plaisir immédiat à la manette : physique fun, destructions spectaculaires et sessions rapides entre amis ou en famille.',
  array['Grok', 'Three.js', 'Physique 3D'],
  'Mathieu',
  null,
  'boumville',
  null,
  'https://latelieria.app/#boum-ville',
  false,
  false,
  'approved',
  24
),
(
  '11111111-1111-4111-8111-111111111105',
  'Les Chroniques du Phare de Verre',
  'livres',
  'Un conte illustré interactif où un gardien de phare collecte les rêves perdus des marins dans des bocaux lumineux.',
  'Exemple de fiche Livre sur L''Atelier IA : un récit court co-écrit avec un modèle de langage et accompagné de 18 illustrations cohérentes.',
  array['LLM Récit', 'Illustration IA'],
  'Atelier Démo',
  null,
  'book-example',
  null,
  'https://latelieria.app/#exemple-livre',
  true,
  false,
  'approved',
  17
),
(
  '11111111-1111-4111-8111-111111111106',
  'Atlas des Cités Suspendues',
  'images',
  'Série de 12 architectures impossibles perchées dans les nuages, mêlant aquarelle japonaise et art déco.',
  'Exemple de fiche Image sur L''Atelier IA : une exploration visuelle autour d''un même fil directeur esthétique, avec les prompts clés partagés.',
  array['Génération d''images IA', 'Upscaler'],
  'Atelier Démo',
  null,
  'image-example',
  null,
  'https://latelieria.app/#exemple-images',
  true,
  false,
  'approved',
  21
),
(
  '11111111-1111-4111-8111-111111111107',
  'IdéeBoard — Carnet de concepts',
  'applis',
  'Une micro-appli web qui transforme une note vocale de 30 secondes en fiche projet structurée prête à partager.',
  'Exemple de fiche Appli sur L''Atelier IA : conçue en un week-end pour capturer les idées à la volée, les classer par thème et exporter une page claire.',
  array['Coding IA', 'Transcription IA'],
  'Atelier Démo',
  null,
  'app-example',
  null,
  'https://latelieria.app/#exemple-appli',
  true,
  false,
  'approved',
  19
)
on conflict (id) do nothing;

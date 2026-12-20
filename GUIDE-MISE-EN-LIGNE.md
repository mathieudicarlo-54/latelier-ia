# Guide de mise en ligne — L'Atelier IA V2 (latelieria.app)

Ce guide explique pas à pas comment mettre **L'Atelier IA V2** en ligne gratuitement sur **Supabase + GitHub + Vercel**.

---

## Nouveautés V2 déjà intégrées
- **8 catégories :** Jeux vidéo, Livres, Images, Musiques, Applications, Vidéos, Créations 3D, Jeux de société.
- **Carte d'identité de transparence** sur chaque fiche (Créateur, Concept, Production, Graphismes, Direction artistique, Tests, Prix).
- **Notation sur 5 critères + bouton « Je veux voir la suite »** avec protection anti-faux-votes en base (`project_votes` + RPC `cast_project_vote`).
- **Pages SEO individuelles** `/creation/[slug]` et **profils créateurs publics** `/createur/[slug]`.
- **Modération complète :** limite de **3 soumissions/jour** par créateur (anti-spam IA) + bouton **Signaler** (`reports`) géré dans ton onglet **Admin**.
- **Zéro faux chiffres :** tous les compteurs démarrent honnêtement à 0.

---

## Étape 1 — Préparer la base de données sur Supabase (gratuit)

1. Connecte-toi sur [supabase.com](https://supabase.com) et ouvre (ou crée) ton projet `latelier-ia`.
2. Dans le menu à gauche, clique sur **SQL Editor** → **New query**.
3. Copie-colle tout le contenu du fichier `supabase/schema.sql`.
   - *(Si tu avais déjà exécuté l'ancien script V1, lance d'abord `drop table if exists public.comments, public.projects cascade;` avant de lancer le nouveau script V2.)*
4. **Important :** remplace `ton-email@exemple.com` (ligne 15) par **ton adresse email d'admin**.
5. Clique sur **Run** → tu dois voir `Success. No rows returned`.
6. Dans **Project Settings → API**, récupère :
   - **Project URL**
   - **anon public** key

---

## Étape 2 — Déployer automatiquement depuis GitHub sur Vercel (gratuit)

Le code V2 est déjà poussé sur ton dépôt GitHub `mathieudicarlo-54/latelier-ia`.

1. Connecte-toi sur [vercel.com](https://vercel.com) avec GitHub → **Add New… → Project** → **Import** sur `latelier-ia`.
2. Dans **Environment Variables**, ajoute ces **3 lignes** :
   - `NEXT_PUBLIC_SUPABASE_URL` = ton *Project URL*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = ta clé *anon public*
   - `NEXT_PUBLIC_ADMIN_EMAIL` = ton adresse email d'admin (identique à `schema.sql`)
3. Clique sur **Deploy** (en 1 à 2 minutes, ton site est en ligne !).

---

## Étape 3 — Brancher `latelieria.app`

1. Dans Vercel → **Settings → Domains** → ajoute `latelieria.app`.
2. Recopie les 2 lignes DNS indiquées chez ton registrar (Cloudflare, Porkbun ou OVHcloud).
3. Dans Supabase → **Authentication → URL Configuration**, renseigne `https://latelieria.app` en **Site URL**.

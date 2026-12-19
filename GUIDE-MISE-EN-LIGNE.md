# Guide de mise en ligne — L'Atelier IA (latelieria.app)

Ce guide explique pas à pas comment mettre **L'Atelier IA** en ligne gratuitement sur **Supabase + GitHub + Vercel**, en 10 à 15 minutes et sans connaissances techniques.

---

## Étape 1 — Préparer la base de données sur Supabase (gratuit)

1. Connecte-toi sur [supabase.com](https://supabase.com) et clique sur **New project**.
2. Choisis un nom (ex. `latelier-ia`), un mot de passe fort, et la région **West EU (Paris)** ou **Frankfurt**. Clique sur **Create new project** (attends ~1 minute).
3. Dans le menu à gauche, clique sur **SQL Editor** puis **New query**.
4. Ouvre le fichier `supabase/schema.sql` de ce dossier et copie tout son contenu dans l'éditeur.
5. **Important :** tout en haut du script (ligne 15), remplace `ton-email@exemple.com` par **ton adresse email** (celle avec laquelle tu te créeras un compte sur le site pour accéder à l'onglet **Admin**).
6. Clique sur **Run** (bouton vert). Tu dois voir `Success. No rows returned`.
7. Récupère tes 2 clés dans **Project Settings** (icône engrenage en bas à gauche) → **API** :
   - **Project URL** (ressemble à `https://xxxxxx.supabase.co`)
   - **anon public** key (la longue clé publique)
   Garde ces deux valeurs sous la main pour l'étape 3.

> **Astuce pratique pour tester vite :** dans Supabase → **Authentication** → **Providers** → **Email**, tu peux désactiver temporairement *Confirm email* si tu veux que les créateurs puissent se connecter immédiatement après inscription sans attendre de mail de confirmation.

---

## Étape 2 — Mettre le code sur GitHub (gratuit)

1. Connecte-toi sur [github.com](https://github.com) et clique sur **+** → **New repository**.
2. Nomme le dépôt `latelier-ia`, laisse-le en **Private** ou **Public**, et clique sur **Create repository** (ne coche pas README).
3. Depuis ton PC (dans le dossier dézippé `latelier-ia`), ouvre un terminal et lance :

```bash
git remote add origin https://github.com/TON-PSEUDO/latelier-ia.git
git branch -M main
git push -u origin main
```

*(Si tu préfères sans terminal : tu peux aussi glisser-déposer les fichiers directement dans GitHub Desktop ou sur github.com via "uploading an existing file".)*

---

## Étape 3 — Mettre le site en ligne sur Vercel (gratuit)

1. Connecte-toi sur [vercel.com](https://vercel.com) avec ton compte GitHub.
2. Clique sur **Add New…** → **Project**, puis **Import** en face de `latelier-ia`.
3. Ouvre la section **Environment Variables** et ajoute ces **3 lignes** :
   - `NEXT_PUBLIC_SUPABASE_URL` = ton *Project URL* de l'étape 1
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = ta clé *anon public* de l'étape 1
   - `NEXT_PUBLIC_ADMIN_EMAIL` = ton adresse email d'admin (la même que dans `schema.sql`)
4. Clique sur **Deploy**.

En 1 à 2 minutes, ton site est en ligne sur une adresse gratuite du type `https://latelier-ia.vercel.app` !

> **Première connexion Admin :** ouvre ton site, clique sur **Compte** en haut à droite, crée ton compte avec l'email mis dans `NEXT_PUBLIC_ADMIN_EMAIL`, et l'onglet **Admin** apparaît automatiquement pour valider les créations.

---

## Étape 4 — Brancher ton nom de domaine `latelieria.app` (quand tu veux)

1. Réserve `latelieria.app` (~15 €/an) chez **Cloudflare Registrar**, **Porkbun** ou **OVHcloud**.
2. Dans Vercel, ouvre ton projet → **Settings** → **Domains** → tape `latelieria.app` et clique sur **Add**.
3. Vercel t'affiche 2 lignes DNS simples (un enregistrement `A` et un `CNAME` pour `www`) à recopier dans la zone DNS de ton registrar.
4. En quelques minutes, `https://latelieria.app` est actif avec le cadenas HTTPS automatique !

*(Pense aussi à ajouter `https://latelieria.app` dans Supabase → Authentication → URL Configuration → Site URL.)*

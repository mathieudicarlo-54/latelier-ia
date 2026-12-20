# Guide de mise en ligne — L'Atelier IA V2.1

Ce guide explique pas à pas comment déployer **L'Atelier IA V2.1** gratuitement sur **Supabase + GitHub + Vercel**, avec droits admin sécurisés côté base et protection anti-double vote côté serveur.

---

## Étape 1 — Préparer la base de données sur Supabase (gratuit)

1. Connecte-toi sur [supabase.com](https://supabase.com) et ouvre (ou crée) ton projet.
2. Dans le menu à gauche, clique sur **SQL Editor** → **New query**.
3. Copie-colle tout le contenu du fichier `supabase/schema.sql` puis clique sur **Run**.
   - Le script `supabase/schema.sql` est **non destructif** : il ne supprime aucune table ni aucune donnée existante. Tu peux le relancer sans risque (il crée seulement ce qui manque et met à jour les fonctions et règles de sécurité).
4. Dans **Project Settings → API**, récupère :
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **anon public** key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - **service_role** key (`SUPABASE_SERVICE_ROLE_KEY`, utilisée uniquement côté serveur par `/api/vote`)

---

## Étape 2 — Déployer sur Vercel depuis GitHub (gratuit)

1. Connecte-toi sur [vercel.com](https://vercel.com) avec GitHub → **Add New… → Project** → **Import** sur ton dépôt `latelier-ia`.
2. Dans **Environment Variables**, ajoute :
   - `NEXT_PUBLIC_SUPABASE_URL` = ton *Project URL*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = ta clé *anon public*
   - `SUPABASE_SERVICE_ROLE_KEY` = ta clé *service_role* (côté serveur uniquement)
   - `VOTE_SECRET` = une longue chaîne aléatoire de ton choix (pour signer les cookies de vote)
   - *(Optionnel, plus tard)* `NEXT_PUBLIC_SITE_URL` = l'URL de ton futur nom de domaine (ex. `https://mon-domaine.fr`)
3. Clique sur **Deploy**.

---

## Étape 3 — Activer ton compte Administrateur dans Supabase

Ton adresse email n'est jamais exposée dans le code public du site. Pour passer ton compte en administrateur :

1. Ouvre ton site déployé, clique sur **Compte** et crée ton compte créateur.
2. Retourne dans Supabase → **SQL Editor** et exécute cette commande en remplaçant `TON_EMAIL_ICI` :

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'TON_EMAIL_ICI');
```

3. Recharge la page du site : l'onglet **Admin** apparaît automatiquement pour valider, mettre en avant, refuser ou traiter les signalements.

---

## Étape 4 — Brancher ton futur nom de domaine (quand tu l'auras réservé)

1. Dans Vercel → **Settings → Domains** → ajoute ton domaine et recopie les 2 lignes DNS chez ton registrar.
2. Ajoute `NEXT_PUBLIC_SITE_URL=https://ton-domaine` dans les variables Vercel et redéploie.
3. Dans Supabase → **Authentication → URL Configuration**, renseigne ton domaine en **Site URL**.

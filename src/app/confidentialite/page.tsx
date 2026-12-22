import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Lock } from "lucide-react";
import PrivacyRequestForm from "@/components/PrivacyRequestForm";
import { SITE_URL, serializeJsonLd } from "@/lib/site";

export const metadata: Metadata = {
  title: "Confidentialité & Cookies (RGPD) — SONGEVIA",
  description:
    "Politique de confidentialité RGPD et politique cookies de SONGEVIA (STRALYKO) : données collectées, droits des utilisateurs, suppression autonome du compte en 2 clics et sous-traitants.",
  alternates: {
    canonical: "/confidentialite",
  },
  openGraph: {
    title: "Confidentialité & Cookies (RGPD) — SONGEVIA",
    description:
      "Protection de tes données personnelles, zéro cookie publicitaire et suppression autonome du compte sur SONGEVIA.",
    url: `${SITE_URL}/confidentialite`,
    type: "website",
  },
};

export default function ConfidentialitePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE_URL}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Confidentialité & Cookies",
        item: `${SITE_URL}/confidentialite`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#070812] text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070812]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Retour à SONGEVIA</span>
          </Link>
          <Link
            href="/a-propos"
            className="text-xs font-semibold text-slate-300 transition hover:text-violet-300"
          >
            Publier &amp; FAQ
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <nav
          aria-label="Fil d'Ariane"
          className="flex items-center gap-1.5 text-xs text-slate-400"
        >
          <Link href="/" className="transition hover:text-white">
            Accueil
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          <span className="font-semibold text-slate-200">
            Confidentialité &amp; Cookies
          </span>
        </nav>

        <section className="rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/35 via-slate-900/90 to-slate-950 p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Lock className="h-3.5 w-3.5" />
            <span>RGPD · Zéro pistage publicitaire</span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Politique de confidentialité &amp; Cookies
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Dernière mise à jour : 21 décembre 2026
          </p>
        </section>

        <div className="space-y-6 text-sm leading-relaxed text-slate-300">
          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              1. Responsable du traitement &amp; données collectées
            </h2>
            <p className="mt-2">
              Le traitement des données personnelles collectées sur{" "}
              <strong>SONGEVIA</strong> est assuré par{" "}
              <strong>STRALYKO</strong> dans le respect du Règlement Général sur la
              Protection des Données (RGPD). Nous collectons uniquement le strict
              nécessaire au fonctionnement de la plateforme :
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Compte créateur :</strong> adresse e-mail de connexion et
                nom public de créateur ;
              </li>
              <li>
                <strong>Contributions publiées :</strong> fiches créations, médias
                associés (images, vidéos, audio) et commentaires ;
              </li>
              <li>
                <strong>Prévention des abus &amp; double vote :</strong> empreinte
                technique anonyme hachée côté serveur (HMAC-SHA256) utilisée
                uniquement pour assurer la fiabilité des votes et limiter les
                requêtes abusives.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              2. Finalités, bases légales et conservation
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong>Exécution du service (art. 6.1.b RGPD) :</strong> création
                et gestion de ton compte, publication et modification de tes
                créations, affichage des commentaires.
              </li>
              <li>
                <strong>Intérêt légitime (art. 6.1.f RGPD) :</strong> modération
                tout public, sécurité de la plateforme, lutte contre le spam et
                prévention du double vote.
              </li>
              <li>
                <strong>Durée de conservation :</strong> tes données de compte et
                créations sont conservées tant que ton compte reste actif, et
                supprimées immédiatement dès que tu décides de fermer ton compte.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.05] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              3. Tes droits RGPD &amp; suppression autonome en 2 clics
            </h2>
            <p className="mt-2">
              Conformément au RGPD, tu disposes des droits d&apos;accès, de
              rectification, d&apos;effacement, de portabilité et d&apos;opposition
              concernant tes données personnelles.
            </p>
            <p className="mt-2">
              <strong>Suppression autonome en 2 clics :</strong> depuis l&apos;espace{" "}
              <strong>« Mon compte »</strong> en haut du site, ton compte, ton
              profil et l&apos;ensemble de tes créations en base de données sont
              supprimés immédiatement. Le nettoyage des médias (images/vidéos) qui
              t&apos;appartiennent dans le stockage est déclenché automatiquement
              avec une nouvelle tentative en cas d&apos;erreur passagère ; si un
              fichier ne pouvait pas être purgé sur le champ, tu en es informé
              explicitement et peux demander sa purge manuelle sous 72 h via le
              formulaire RGPD ci-dessous.
            </p>
            <p className="mt-2">
              Si tu estimes que tes droits ne sont pas respectés, tu peux également
              introduire une réclamation auprès de la{" "}
              <a
                href="https://www.cnil.fr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-300 underline hover:text-emerald-200"
              >
                CNIL (https://www.cnil.fr)
              </a>
              .
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              4. Sous-traitants techniques
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong>Vercel Inc. :</strong> hébergement de l&apos;application web
                et statistiques de fréquentation agrégées (Vercel Analytics).
              </li>
              <li>
                <strong>Supabase Inc. :</strong> base de données PostgreSQL,
                authentification sécurisée et stockage des fichiers médias.
              </li>
            </ul>
            <p className="mt-2">
              Aucune donnée personnelle n&apos;est vendue, louée ou cédée à des
              courtiers publicitaires.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              5. Politique Cookies
            </h2>
            <p className="mt-2">
              SONGEVIA n&apos;utilise <strong>aucun cookie publicitaire</strong>{" "}
              ni aucun traceur de pistage inter-sites. Seuls des éléments strictement
              nécessaires au fonctionnement du service sont utilisés :
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Session d&apos;authentification (Supabase Auth) :</strong>{" "}
                stockage technique pour maintenir ta connexion si tu possèdes un
                compte ;
              </li>
              <li>
                <strong>Cookie technique anti-double vote (<code>latelier_voter</code>) :</strong>{" "}
                cookie signé <code>HttpOnly</code> (durée de vie :{" "}
                <strong>365 jours</strong>) posé uniquement lors d&apos;un vote sur{" "}
                <code>/api/vote</code> afin d&apos;empêcher les votes multiples et de
                permettre de cocher/décocher ton choix ;
              </li>
              <li>
                <strong>Mesure d&apos;audience respectueuse :</strong> Vercel
                Analytics, fonctionnant de manière agrégée sans cookies
                publicitaires. SONGEVIA compte aussi les arrivées par source et les ouvertures de fiches publiques dans Supabase, sans cookie ni lien avec ton compte. Le serveur utilise temporairement ton adresse IP pour estimer les visiteurs du jour dans un compteur partagé, sans enregistrer cette adresse dans les statistiques. Le compteur est effacé à la première mesure du jour suivant et les totaux sont purgés au-delà de 30 jours lors des nouvelles mesures. Le signal Do Not Track désactive ce compteur interne.
              </li>
            </ul>
          </section>

          <section
            id="contact-rgpd"
            className="rounded-2xl border border-violet-500/25 bg-slate-900/80 p-6"
          >
            <h2 className="font-display text-lg font-bold text-white">
              6. Exercer tes droits / Contacter STRALYKO (canal RGPD)
            </h2>
            <p className="mt-2">
              Pour toute demande relative à tes données personnelles (accès,
              rectification, effacement, opposition, portabilité ou purge manuelle
              de média sous 72 h), utilise directement le formulaire sécurisé
              ci-dessous.
            </p>
            <PrivacyRequestForm />
          </section>
        </div>

        <nav
          aria-label="Pages juridiques"
          className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-6 text-xs text-slate-300"
        >
          <Link
            href="/mentions-legales"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 font-semibold transition hover:border-violet-400/50 hover:text-violet-300"
          >
            Mentions légales
          </Link>
          <Link
            href="/cgu"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 font-semibold transition hover:border-violet-400/50 hover:text-violet-300"
          >
            CGU &amp; Charte
          </Link>
          <Link
            href="/a-propos"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 font-semibold transition hover:border-violet-400/50 hover:text-violet-300"
          >
            Comment publier &amp; FAQ
          </Link>
        </nav>
      </main>
    </div>
  );
}

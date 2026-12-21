import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronRight, FileText } from "lucide-react";
import { SITE_URL, serializeJsonLd } from "@/lib/site";

export const metadata: Metadata = {
  title: "CGU & Charte de publication — L'Atelier IA",
  description:
    "Conditions Générales d'Utilisation et charte tout public de L'Atelier IA (STRALYKO) : modération, droits d'auteur des créations IA, signalement LCEN et responsabilités.",
  alternates: {
    canonical: "/cgu",
  },
  openGraph: {
    title: "CGU & Charte de publication — L'Atelier IA",
    description:
      "Règles de publication, charte tout public, droits d'auteur et modération sur L'Atelier IA.",
    url: `${SITE_URL}/cgu`,
    type: "website",
  },
};

export default function CguPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE_URL}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "CGU & Charte",
        item: `${SITE_URL}/cgu`,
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
            <span>Retour à L&apos;Atelier IA</span>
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
          <span className="font-semibold text-slate-200">CGU &amp; Charte</span>
        </nav>

        <section className="rounded-3xl border border-violet-500/25 bg-gradient-to-br from-violet-950/40 via-slate-900/90 to-slate-950 p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
            <FileText className="h-3.5 w-3.5" />
            <span>Règles de la communauté</span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Conditions Générales d&apos;Utilisation &amp; Charte
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Dernière mise à jour : 21 décembre 2026
          </p>
        </section>

        <div className="space-y-6 text-sm leading-relaxed text-slate-300">
          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              1. Objet de la plateforme
            </h2>
            <p className="mt-2">
              <strong>L&apos;Atelier IA</strong> (édité par{" "}
              <strong>STRALYKO</strong>) est une vitrine francophone 100 %
              transparente dédiée aux créations imaginées par des humains et
              réalisées avec l&apos;aide de l&apos;intelligence artificielle (jeux
              vidéo, livres, images, musiques, applications, vidéos, créations 3D
              et jeux de société). L&apos;utilisation du site implique l&apos;acceptation
              sans réserve des présentes CGU.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              2. Inscription, modération et re-modération
            </h2>
            <p className="mt-2">
              La consultation, les votes et les commentaires sont accessibles à
              tous dans le respect de la charte. La publication d&apos;une création
              nécessite un compte gratuit.
            </p>
            <p className="mt-2">
              Toute nouvelle création est placée <strong>en attente de validation</strong>{" "}
              avant sa mise en ligne publique. De même, toute modification
              ultérieure d&apos;une fiche par son créateur entraîne automatiquement
              un nouveau passage en validation afin de garantir la conformité
              continue à la charte.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              3. Charte de publication &amp; protection des mineurs
            </h2>
            <p className="mt-2">
              L&apos;Atelier IA est un espace strictement <strong>tout public</strong>,
              conçu pour être accessible aux familles et aux plus jeunes. Sont
              strictement interdits dans les créations, pseudos, médias et
              commentaires :
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>les grossièretés, insultes, harcèlement ou propos diffamatoires ;</li>
              <li>tout contenu sexuel, pornographique ou réservé aux adultes ;</li>
              <li>tout contenu violent, choquant, haineux, discriminatoire ou illégal ;</li>
              <li>les arnaques, liens malveillants, usurpations d&apos;identité ou contenus trompeurs.</li>
            </ul>
            <p className="mt-3">
              Un filtrage automatique bloque immédiatement les commentaires hors
              charte. En cas de non-respect répété ou grave, la modération peut
              supprimer le contenu concerné et bloquer le compte associé.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              4. Droits d&apos;auteur, transparence IA et licence d&apos;affichage
            </h2>
            <p className="mt-2">
              Chaque créateur garantit disposer des droits et autorisations
              nécessaires sur l&apos;ensemble des textes, visuels, musiques, vidéos
              et liens qu&apos;il soumet, et s&apos;engage à renseigner honnêtement la{" "}
              <strong>carte d&apos;identité de transparence</strong> (part humaine,
              part IA et outils utilisés).
            </p>
            <p className="mt-2">
              Le créateur conserve l&apos;intégralité de ses droits sur ses œuvres.
              En publiant une fiche sur L&apos;Atelier IA, il concède à STRALYKO
              une licence non exclusive, gratuite et mondiale d&apos;hébergement,
              d&apos;affichage et de promotion sur la plateforme. Cette licence est{" "}
              <strong>révocable à tout moment</strong> par la simple suppression de
              la fiche ou du compte depuis l&apos;espace personnel.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              5. Procédure de signalement &amp; retrait (LCEN)
            </h2>
            <p className="mt-2">
              Tout visiteur peut signaler une création ou un comportement abusif via
              le bouton <strong>« Signaler »</strong> présent sur chaque fiche. Les
              créateurs peuvent également supprimer les commentaires publiés sur
              leurs propres fiches. STRALYKO s&apos;engage à examiner chaque
              signalement dans les meilleurs délais et à retirer promptement tout
              contenu manifestement illicite.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              6. Limitation de responsabilité
            </h2>
            <p className="mt-2">
              L&apos;Atelier IA agit en qualité d&apos;hébergeur et de vitrine de
              découverte. STRALYKO ne saurait être tenu responsable du contenu, de
              la disponibilité, de la sécurité ou des conditions commerciales des
              sites et plateformes tiers vers lesquels renvoient les fiches (tels
              qu&apos;itch.io, YouTube, boutiques externes ou pages personnelles).
            </p>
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
            href="/confidentialite"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 font-semibold transition hover:border-violet-400/50 hover:text-violet-300"
          >
            Confidentialité &amp; Cookies (RGPD)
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

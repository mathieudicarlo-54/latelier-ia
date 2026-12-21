import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Scale } from "lucide-react";
import { SITE_URL, serializeJsonLd } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mentions légales — L'Atelier IA",
  description:
    "Mentions légales de la plateforme communautaire L'Atelier IA (éditée par STRALYKO) : éditeur, hébergement Vercel & Supabase, propriété intellectuelle et signalement.",
  alternates: {
    canonical: "/mentions-legales",
  },
  openGraph: {
    title: "Mentions légales — L'Atelier IA",
    description:
      "Informations légales, hébergement et procédure de signalement sur L'Atelier IA.",
    url: `${SITE_URL}/mentions-legales`,
    type: "website",
  },
};

export default function MentionsLegalesPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE_URL}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Mentions légales",
        item: `${SITE_URL}/mentions-legales`,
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
          <span className="font-semibold text-slate-200">Mentions légales</span>
        </nav>

        <section className="rounded-3xl border border-violet-500/25 bg-gradient-to-br from-violet-950/40 via-slate-900/90 to-slate-950 p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300">
            <Scale className="h-3.5 w-3.5" />
            <span>Informations légales (LCEN)</span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Mentions légales
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Dernière mise à jour : 21 décembre 2026
          </p>
        </section>

        <div className="space-y-6 text-sm leading-relaxed text-slate-300">
          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              1. Éditeur du site
            </h2>
            <p className="mt-2">
              Le site <strong>L&apos;Atelier IA</strong> (accessible à l&apos;adresse{" "}
              <span className="text-violet-300">{SITE_URL}</span>) est une
              plateforme communautaire indépendante éditée sous le nom éditorial{" "}
              <strong>STRALYKO</strong>.
            </p>
            <p className="mt-2">
              Conformément à l&apos;article 6 III-2 de la loi n° 2004-575 du 21 juin
              2004 pour la confiance dans l&apos;économie numérique (LCEN),
              s&apos;agissant d&apos;un site édité à titre non professionnel, les
              éléments d&apos;identification personnelle de l&apos;éditeur sont
              conservés par l&apos;hébergeur et ne sont communicables que sur
              réquisition de l&apos;autorité judiciaire.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              2. Hébergement
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong>Hébergement applicatif (site web) :</strong> Vercel Inc.,
                440 N Barranca Ave #4133, Covina, CA 91723, États-Unis —{" "}
                <a
                  href="https://vercel.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-300 underline hover:text-violet-200"
                >
                  https://vercel.com
                </a>
                .
              </li>
              <li>
                <strong>
                  Hébergement base de données, authentification &amp; médias :
                </strong>{" "}
                Supabase Inc., 970 Toa Payoh North #07-04, Singapour (infrastructure
                cloud AWS) —{" "}
                <a
                  href="https://supabase.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-300 underline hover:text-violet-200"
                >
                  https://supabase.com
                </a>
                .
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              3. Propriété intellectuelle
            </h2>
            <p className="mt-2">
              La structure générale du site, le code source, l&apos;interface,
              l&apos;identité visuelle et la marque éditoriale{" "}
              <strong>STRALYKO / L&apos;Atelier IA</strong> sont protégés par le
              droit de la propriété intellectuelle. Toute reproduction ou
              réutilisation non autorisée est interdite.
            </p>
            <p className="mt-2">
              Chaque créateur reste pleinement titulaire des droits attachés aux
              créations, textes, médias et liens qu&apos;il soumet sur la
              plateforme, dans les conditions prévues par nos{" "}
              <Link href="/cgu" className="text-violet-300 underline hover:text-violet-200">
                Conditions Générales d&apos;Utilisation
              </Link>
              .
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              4. Signalement d&apos;un contenu illicite
            </h2>
            <p className="mt-2">
              Si tu constates une création, un média ou un commentaire contraire à
              la loi ou à notre charte tout public, tu peux utiliser le bouton{" "}
              <strong>« Signaler »</strong> présent sur chaque fiche création.
              Les signalements sont examinés rapidement par la modération afin de
              retirer promptement tout contenu manifestement illicite.
            </p>
          </section>
        </div>

        <nav
          aria-label="Pages juridiques"
          className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-6 text-xs text-slate-300"
        >
          <Link
            href="/cgu"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 font-semibold transition hover:border-violet-400/50 hover:text-violet-300"
          >
            CGU &amp; Charte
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

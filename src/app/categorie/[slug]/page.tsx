import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Heart,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import { getAllApprovedProjects } from "@/lib/data";
import { formatProjectPrice } from "@/lib/format";
import { SITE_URL, serializeJsonLd } from "@/lib/site";
import {
  CATEGORIES,
  CATEGORY_MAP,
  compareRanking,
  getTotalCriteriaVotes,
  type CategoryId,
} from "@/lib/types";
import ProjectCover from "@/components/ProjectCover";

export const dynamic = "force-dynamic";

const CATEGORY_SEO: Record<
  CategoryId,
  { title: string; description: string; intro: string }
> = {
  "jeux-video": {
    title: "Jeux vidéo créés avec l'IA — SONGEVIA",
    description:
      "Découvre des jeux vidéo indépendants, prototypes 3D, jeux web et aventures imaginés par des humains et réalisés avec l'IA en toute transparence.",
    intro:
      "Des jeux vidéo imaginés par des créateurs indépendants et façonnés avec l'IA : prototypes jouables, aventures originales et terrains de jeu 3D, avec carte d'identité de transparence complète.",
  },
  livres: {
    title: "Livres et récits créés avec l'IA — SONGEVIA",
    description:
      "Romans, contes illustrés, bandes dessinées et univers littéraires conçus avec l'IA et partagés en toute transparence sur SONGEVIA.",
    intro:
      "Romans, contes illustrés, nouvelles et univers narratifs : découvre comment des auteurs s'appuient sur l'IA pour écrire, illustrer et partager leurs histoires.",
  },
  images: {
    title: "Images et concepts visuels créés avec l'IA — SONGEVIA",
    description:
      "Séries artistiques, concepts visuels, illustrations et design créés avec l'IA en toute transparence, avec vrais retours humains.",
    intro:
      "Concepts visuels, directions artistiques et séries illustrées : explore les univers graphiques conçus avec l'IA et partage ton regard avec leurs créateurs.",
  },
  musiques: {
    title: "Musiques créées avec l'IA — SONGEVIA",
    description:
      "Écoute des morceaux originaux, bandes originales et ambiances sonores composés avec l'IA et présentés en toute transparence sur SONGEVIA.",
    intro:
      "Morceaux originaux, thèmes de jeux et ambiances sonores : écoute les créations musicales assistées par IA et vote pour celles que tu veux voir évoluer.",
  },
  applications: {
    title: "Applications et outils créés avec l'IA — SONGEVIA",
    description:
      "Outils malins, utilitaires, prototypes et applications web conçus avec l'IA par des créateurs indépendants sur SONGEVIA.",
    intro:
      "Utilitaires du quotidien, outils créatifs et expériences web : teste des applications imaginées par des humains et développées avec l'intelligence artificielle.",
  },
  videos: {
    title: "Vidéos et courts-métrages créés avec l'IA — SONGEVIA",
    description:
      "Regarde des courts-métrages, animations, bandes-annonces et expériences vidéo réalisées avec l'IA en toute transparence.",
    intro:
      "Courts-métrages, animations et trailers : découvre des projets vidéo conçus avec l'IA et encourage leurs réalisateurs avec de vrais retours humains.",
  },
  "creations-3d": {
    title: "Créations 3D et modèles STL créés avec l'IA — SONGEVIA",
    description:
      "Modèles 3D, fichiers STL, figurines, décors et objets pensés pour l'impression 3D, conçus avec l'IA sur SONGEVIA.",
    intro:
      "Figurines, décors, objets utiles et modèles STL prêts à imprimer : explore des créations 3D imaginées par des passionnés et générées avec l'IA.",
  },
  "jeux-de-societe": {
    title: "Jeux de société créés avec l'IA — SONGEVIA",
    description:
      "Jeux de cartes, plateaux originaux, prototypes imprimables et règles inventées avec l'aide de l'IA sur SONGEVIA.",
    intro:
      "Jeux de cartes, plateaux et prototypes Print & Play : découvre des jeux de société originaux conçus et illustrés avec l'aide de l'IA.",
  },
};

function isCategoryId(value: string): value is CategoryId {
  return value in CATEGORY_MAP;
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isCategoryId(slug)) {
    return { title: "Catégorie introuvable — SONGEVIA" };
  }

  const seo = CATEGORY_SEO[slug];
  return {
    title: seo.title,
    description: seo.description,
    alternates: {
      canonical: `/categorie/${slug}`,
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: `${SITE_URL}/categorie/${slug}`,
      type: "website",
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  if (!isCategoryId(slug)) {
    notFound();
  }

  const cat = CATEGORY_MAP[slug];
  const seo = CATEGORY_SEO[slug];
  const allProjects = await getAllApprovedProjects();
  const projects = allProjects
    .filter((p) => p.category === slug)
    .sort(compareRanking);

  const pageUrl = `${SITE_URL}/categorie/${cat.id}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: seo.title,
        description: seo.description,
        url: pageUrl,
        inLanguage: "fr-FR",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Accueil",
            item: `${SITE_URL}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: cat.label,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#080716] text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080716]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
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

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Fil d'Ariane"
          className="flex items-center gap-1.5 text-xs text-slate-400"
        >
          <Link href="/" className="transition hover:text-white">
            Accueil
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          <span className="font-semibold text-slate-200">{cat.label}</span>
        </nav>

        {/* Hero Catégorie */}
        <section
          style={{
            borderColor: `${cat.color}40`,
          }}
          className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-[#13112B]/95 via-[#0E0C24]/90 to-[#080716] p-6 sm:p-8"
        >
          <div
            style={{ backgroundColor: cat.glow }}
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl opacity-45"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span
                style={{ backgroundColor: cat.color }}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white shadow-sm"
              >
                {cat.label}
              </span>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {cat.label} {["jeux-video", "livres", "jeux-de-societe"].includes(cat.id) ? "créés" : "créées"} avec l&apos;IA
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
                {seo.intro}
              </p>
            </div>

            <Link
              href="/"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110 sm:text-sm"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Proposer dans {cat.label}</span>
            </Link>
          </div>
        </section>

        {/* Créations publiées */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">
              Créations publiées ({projects.length})
            </h2>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center sm:p-12">
              <p className="font-display text-lg font-bold text-white">
                Aucune création dans « {cat.label} » pour le moment
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                Sois le premier créateur à partager une œuvre dans cette
                catégorie et à recevoir les premiers retours humains de la
                communauté.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-500"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Proposer ma création</span>
                </Link>
                <Link
                  href="/a-propos"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  Comment ça marche ?
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => {
                const priceLabel = formatProjectPrice(p);
                const totalCriteria = getTotalCriteriaVotes(p);
                return (
                  <Link
                    key={p.id}
                    href={`/creation/${p.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/80 transition hover:-translate-y-1 hover:border-violet-400/40"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#080716]">
                      <ProjectCover
                        title={p.title}
                        category={p.category}
                        coverUrl={p.cover_url}
                        coverVariant={p.cover_variant}
                      />
                      <div className="absolute left-3 top-3 flex items-center gap-1.5">
                        <span
                          style={{ backgroundColor: cat.color }}
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                        >
                          {cat.label}
                        </span>
                        <span className="rounded-full border border-white/20 bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                          {priceLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="flex items-center justify-between gap-2 font-display text-lg font-bold text-white group-hover:text-violet-300">
                        <span className="truncate">{p.title}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Par {p.creator_name}
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-300">
                        {p.pitch}
                      </p>
                      <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                          Voir la suite : {p.want_more_count || 0}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5 text-fuchsia-400" />
                          {totalCriteria}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Autres catégories */}
        <section className="border-t border-white/10 pt-8">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400">
            Explorer les autres catégories
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {CATEGORIES.filter((c) => c.id !== cat.id).map((other) => (
              <Link
                key={other.id}
                href={`/categorie/${other.id}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-white/25 hover:bg-white/10"
              >
                <span
                  style={{ backgroundColor: other.color }}
                  className="h-2 w-2 rounded-full"
                />
                <span>{other.label}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

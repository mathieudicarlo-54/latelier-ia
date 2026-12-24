import FounderBadge from "@/components/FounderBadge";
import { CreatorPhoto } from "@/components/ProfilePhoto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Heart, Layers, Sparkles } from "lucide-react";
import { getCreatorBySlug, isFounder } from "@/lib/data";
import { CATEGORY_MAP } from "@/lib/types";
import ProjectCover from "@/components/ProjectCover";
import { SITE_URL, serializeJsonLd } from "@/lib/site";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCreatorBySlug(slug);
  if (!data) {
    return { title: "Créateur introuvable — SONGEVIA" };
  }

  return {
    title: `${data.profile.name} — Profil créateur | SONGEVIA`,
    description: data.profile.bio,
    alternates: {
      canonical: `/createur/${encodeURIComponent(slug)}`,
    },
    openGraph: {
      url: `${SITE_URL}/createur/${encodeURIComponent(slug)}`,
      title: `${data.profile.name} sur SONGEVIA`,
      description: data.profile.bio,
      type: "profile",
    },
  };
}

export default async function CreatorPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getCreatorBySlug(slug);

  if (!data) {
    notFound();
  }

  const { profile, projects } = data;
  const creatorId = projects.every(p => p.creator_id === projects[0]?.creator_id) ? projects[0]?.creator_id : null;
  const founder = await isFounder(creatorId);
  const totalWantMore = projects.reduce(
    (sum, p) => sum + (p.want_more_count || 0),
    0
  );
  const totalFavorites = projects.reduce(
    (sum, p) => sum + (p.votes_favorite || 0),
    0
  );

  const pageUrl = `${SITE_URL}/createur/${encodeURIComponent(slug)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        url: pageUrl,
        inLanguage: "fr-FR",
        mainEntity: {
          "@type": "Person",
          name: profile.name,
          description: profile.bio,
          url: pageUrl,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: profile.name, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-[#F8F7FC] text-[#14112E] dark:bg-[#080716] dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#080716]/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-700 transition hover:text-violet-600 dark:text-slate-200 dark:hover:text-violet-300"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">Retour à SONGEVIA</span>
          </Link>
          <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
            Profil créateur
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        {/* Creator Header Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm dark:border-indigo-400/15 dark:bg-[#13112B]/85 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-500 font-display text-2xl font-bold text-white shadow-lg sm:h-16 sm:w-16">
                <CreatorPhoto name={profile.name} id={creatorId} />
              </div>
              <div className="min-w-0">
                <h1 className="break-words font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                  {profile.name}
                </h1>
                {founder && <FounderBadge />}
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {profile.bio}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:shrink-0">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-2 py-2.5 text-center dark:border-white/10 dark:bg-white/5 sm:px-4 sm:py-3">
                <Layers className="mx-auto h-4 w-4 text-violet-500" />
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white sm:text-xl">
                  {projects.length}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 sm:text-[11px]">
                  Créations
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-2 py-2.5 text-center dark:border-white/10 dark:bg-white/5 sm:px-4 sm:py-3">
                <Sparkles className="mx-auto h-4 w-4 text-amber-500" />
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white sm:text-xl">
                  {totalWantMore}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 sm:text-[11px]">
                  Veulent la suite
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-2 py-2.5 text-center dark:border-white/10 dark:bg-white/5 sm:px-4 sm:py-3">
                <Heart className="mx-auto h-4 w-4 text-pink-500" />
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white sm:text-xl">
                  {totalFavorites}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 sm:text-[11px]">
                  Coups de cœur
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Creator's Projects */}
        <section>
          <h2 className="mb-5 font-display text-xl font-bold text-slate-900 dark:text-white">
            Créations publiées ({projects.length})
          </h2>

          {projects.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-white/15 dark:text-slate-400">
              Aucune création publiée pour le moment.
            </p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => {
                const cat = CATEGORY_MAP[p.category];
                return (
                  <Link
                    key={p.id}
                    href={`/creation/${p.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/85 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-violet-500/60 hover:shadow-lg dark:border-indigo-400/15 dark:bg-[#13112B]/85"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#080716]">
                      <ProjectCover
                        title={p.title}
                        category={p.category}
                        coverUrl={p.cover_url}
                        coverVariant={p.cover_variant}
                      />
                      <span
                        style={{ backgroundColor: cat.color }}
                        className="absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                      >
                        {cat.label}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="flex items-center justify-between gap-2 font-display text-lg font-bold text-slate-900 group-hover:text-violet-600 dark:text-white dark:group-hover:text-violet-300">
                        <span className="truncate">{p.title}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                        {p.pitch}
                      </p>
                      <div className="mt-auto flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
                        <span>
                          Veulent la suite : {p.want_more_count || 0}
                        </span>
                        <span>Coups de cœur : {p.votes_favorite || 0}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

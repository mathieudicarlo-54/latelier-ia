import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectBySlug } from "@/lib/data";
import { getNumericPriceEur } from "@/lib/format";
import { SITE_URL, serializeJsonLd } from "@/lib/site";
import { CATEGORY_MAP, type CategoryId } from "@/lib/types";
import CreationDetailClient from "@/components/CreationDetailClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function schemaTypeForCategory(category: CategoryId): string {
  switch (category) {
    case "jeux-video":
      return "VideoGame";
    case "applications":
      return "SoftwareApplication";
    case "musiques":
      return "MusicRecording";
    case "livres":
      return "Book";
    default:
      return "CreativeWork";
  }
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProjectBySlug(slug);
  if (!result) {
    return {
      title: "Création introuvable — L'Atelier IA",
    };
  }

  const { project } = result;
  const cat = CATEGORY_MAP[project.category];
  return {
    title: `${project.title} (${cat.label}) — L'Atelier IA`,
    description: project.pitch,
    alternates: {
      canonical: `/creation/${project.slug}`,
    },
    openGraph: {
      title: `${project.title} — L'Atelier IA`,
      description: project.pitch,
      url: `${SITE_URL}/creation/${project.slug}`,
      type: "article",
      images: project.cover_url ? [project.cover_url] : undefined,
    },
  };
}

export default async function CreationPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await getProjectBySlug(slug);

  if (!result) {
    notFound();
  }

  const { project, comments, totalComments } = result;
  const cat = CATEGORY_MAP[project.category];
  const pageUrl = `${SITE_URL}/creation/${project.slug}`;
  const numericPrice = getNumericPriceEur(project);

  const workSchema: Record<string, unknown> = {
    "@type": schemaTypeForCategory(project.category),
    name: project.title,
    description: project.pitch || project.description,
    url: pageUrl,
    inLanguage: "fr-FR",
    datePublished: project.created_at,
    author: {
      "@type": "Person",
      name: project.creator_name,
      url: `${SITE_URL}/createur/${project.creator_slug || "stralyko"}`,
    },
    ...(project.cover_url ? { image: project.cover_url } : {}),
    ...(project.ai_tools?.length ? { keywords: project.ai_tools.join(", ") } : {}),
    ...(numericPrice !== null
      ? {
          offers: {
            "@type": "Offer",
            price: numericPrice === 0 ? "0" : numericPrice.toFixed(2),
            priceCurrency: "EUR",
            availability: "https://schema.org/InStock",
            url: project.project_url || pageUrl,
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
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
        item: `${SITE_URL}/categorie/${cat.id}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: project.title,
        item: pageUrl,
      },
    ],
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [workSchema, breadcrumbSchema],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <CreationDetailClient
        initialProject={project}
        initialComments={comments}
        initialTotalComments={totalComments}
      />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectBySlug } from "@/lib/data";
import { CATEGORY_MAP } from "@/lib/types";
import CreationDetailClient from "@/components/CreationDetailClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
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
    openGraph: {
      title: `${project.title} — L'Atelier IA`,
      description: project.pitch,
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

  return (
    <CreationDetailClient
      initialProject={result.project}
      initialComments={result.comments}
    />
  );
}

import type { MetadataRoute } from "next";
import { getAllApprovedProjects } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import { CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/a-propos`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/mentions-legales`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/cgu`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/confidentialite`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    ...CATEGORIES.map((cat) => ({
      url: `${SITE_URL}/categorie/${cat.id}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];

  try {
    const projects = await getAllApprovedProjects();
    const creationEntries: MetadataRoute.Sitemap = projects.map((p) => ({
      url: `${SITE_URL}/creation/${p.slug}`,
      lastModified: p.created_at ? new Date(p.created_at) : now,
      changeFrequency: "weekly",
      priority: 0.9,
    }));

    const creatorSlugs = Array.from(
      new Set(projects.map((p) => p.creator_slug).filter(Boolean))
    );
    const creatorEntries: MetadataRoute.Sitemap = creatorSlugs.map((slug) => ({
      url: `${SITE_URL}/createur/${slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    }));

    return [...staticEntries, ...creationEntries, ...creatorEntries];
  } catch {
    return staticEntries;
  }
}

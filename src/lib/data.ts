import { createClient } from "@supabase/supabase-js";
import { SEED_COMMENTS, SEED_CREATORS, SEED_PROJECTS } from "./seedData";
import { isSupabaseConfigured } from "./supabase";
import type { CommentItem, CreatorProfile, Project } from "./types";

function getServerSupabase() {
  if (!isSupabaseConfigured()) return null;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
}

// Quand Supabase est configuré, on lit UNIQUEMENT la base réelle :
// jamais de retour automatique sur SEED_PROJECTS si la base est vide.
export async function getAllApprovedProjects(): Promise<Project[]> {
  const supabase = getServerSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false });
    if (error) {
      return [];
    }
    return (data as Project[]) || [];
  }
  return SEED_PROJECTS.filter((p) => p.status === "approved");
}

export const DETAIL_COMMENTS_PAGE_SIZE = 20;

export async function getProjectBySlug(
  slug: string
): Promise<{
  project: Project;
  comments: CommentItem[];
  totalComments: number;
} | null> {
  const supabase = getServerSupabase();
  if (supabase) {
    const { data: project, error } = await supabase
      .from("projects")
      .select("*")
      .eq("slug", slug)
      .eq("status", "approved")
      .maybeSingle();

    if (error || !project) {
      return null;
    }

    const { data: comments, count } = await supabase
      .from("comments")
      .select("*", { count: "exact" })
      .eq("project_id", project.id)
      .order("created_at", { ascending: false })
      .range(0, DETAIL_COMMENTS_PAGE_SIZE - 1);

    const rows = (comments as CommentItem[]) || [];
    return {
      project: project as Project,
      comments: rows,
      totalComments: typeof count === "number" ? count : rows.length,
    };
  }

  const local = SEED_PROJECTS.find(
    (p) => p.slug === slug && p.status === "approved"
  );
  if (!local) return null;
  const allLocal = SEED_COMMENTS.filter((c) => c.project_id === local.id);
  return {
    project: local,
    comments: allLocal.slice(0, DETAIL_COMMENTS_PAGE_SIZE),
    totalComments: allLocal.length,
  };
}

export async function getCreatorBySlug(
  slug: string
): Promise<{ profile: CreatorProfile; projects: Project[] } | null> {
  const all = await getAllApprovedProjects();
  const creatorProjects = all.filter((p) => p.creator_slug === slug);

  if (isSupabaseConfigured()) {
    if (creatorProjects.length === 0) return null;
    const knownBio =
      slug === "stralyko"
        ? SEED_CREATORS.stralyko.bio
        : "Créateur sur SONGEVIA : des idées humaines qui prennent vie grâce à l'IA.";
    return {
      profile: {
        slug,
        name: creatorProjects[0].creator_name,
        bio: knownBio,
      },
      projects: creatorProjects,
    };
  }

  if (creatorProjects.length === 0 && !SEED_CREATORS[slug]) {
    return null;
  }

  const known = SEED_CREATORS[slug];
  return {
    profile: known || {
      slug,
      name: creatorProjects[0]?.creator_name || slug,
      bio: "Créateur sur SONGEVIA : des idées humaines qui prennent vie grâce à l'IA.",
    },
    projects: creatorProjects,
  };
}

export async function isFounder(id: string | null | undefined) {
  const db = getServerSupabase();
  if (!id || !db) return false;
  const {data} = await db.rpc("creator_highlights");
  return data?.founders?.includes(id) === true;
}

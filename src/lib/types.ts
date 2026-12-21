export type CategoryId =
  | "jeux-video"
  | "livres"
  | "images"
  | "musiques"
  | "applications"
  | "videos"
  | "creations-3d"
  | "jeux-de-societe";

export type ProjectStatus = "pending" | "approved" | "rejected";

export type SortMode = "ranking" | "recent" | "want_more" | "favorite" | "top_rated";

export type VoteType =
  | "originality"
  | "execution"
  | "favorite"
  | "potential"
  | "technical"
  | "want_more";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  glow: string;
  softBg: string;
  shortDesc: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "jeux-video",
    label: "Jeux vidéo",
    color: "#7C3AED",
    glow: "rgba(124, 58, 237, 0.35)",
    softBg: "rgba(124, 58, 237, 0.14)",
    shortDesc: "Prototypes, mondes 3D, jeux web & aventures",
  },
  {
    id: "livres",
    label: "Livres",
    color: "#F59E0B",
    glow: "rgba(245, 158, 11, 0.35)",
    softBg: "rgba(245, 158, 11, 0.14)",
    shortDesc: "Romans, contes illustrés, BD & univers",
  },
  {
    id: "images",
    label: "Images",
    color: "#EC4899",
    glow: "rgba(236, 72, 153, 0.35)",
    softBg: "rgba(236, 72, 153, 0.14)",
    shortDesc: "Concepts visuels, séries artistiques & design",
  },
  {
    id: "musiques",
    label: "Musiques",
    color: "#10B981",
    glow: "rgba(16, 185, 129, 0.35)",
    softBg: "rgba(16, 185, 129, 0.14)",
    shortDesc: "Morceaux, bandes originales & ambiances",
  },
  {
    id: "applications",
    label: "Applications",
    color: "#06B6D4",
    glow: "rgba(6, 182, 212, 0.35)",
    softBg: "rgba(6, 182, 212, 0.14)",
    shortDesc: "Outils malins, utilitaires & expériences web",
  },
  {
    id: "videos",
    label: "Vidéos",
    color: "#EF4444",
    glow: "rgba(239, 68, 68, 0.35)",
    softBg: "rgba(239, 68, 68, 0.14)",
    shortDesc: "Courts-métrages, animations & trailers IA",
  },
  {
    id: "creations-3d",
    label: "Créations 3D",
    color: "#3B82F6",
    glow: "rgba(59, 130, 246, 0.35)",
    softBg: "rgba(59, 130, 246, 0.14)",
    shortDesc: "Modèles STL, figurines, décors & impression 3D",
  },
  {
    id: "jeux-de-societe",
    label: "Jeux de société",
    color: "#F97316",
    glow: "rgba(249, 115, 22, 0.35)",
    softBg: "rgba(249, 115, 22, 0.14)",
    shortDesc: "Jeux de cartes, plateaux & règles originales",
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
) as Record<CategoryId, CategoryMeta>;

export interface VoteCriterionMeta {
  id: Exclude<VoteType, "want_more">;
  label: string;
  shortLabel: string;
  field: keyof Pick<
    Project,
    | "votes_originality"
    | "votes_execution"
    | "votes_favorite"
    | "votes_potential"
    | "votes_technical"
  >;
}

export const VOTE_CRITERIA: VoteCriterionMeta[] = [
  {
    id: "originality",
    label: "Originalité de l'idée",
    shortLabel: "Originalité",
    field: "votes_originality",
  },
  {
    id: "execution",
    label: "Qualité de réalisation",
    shortLabel: "Réalisation",
    field: "votes_execution",
  },
  {
    id: "favorite",
    label: "Coup de cœur",
    shortLabel: "Coup de cœur",
    field: "votes_favorite",
  },
  {
    id: "potential",
    label: "Potentiel du projet",
    shortLabel: "Potentiel",
    field: "votes_potential",
  },
  {
    id: "technical",
    label: "Qualité technique",
    shortLabel: "Technique",
    field: "votes_technical",
  },
];

export interface TransparencyIdentity {
  concept: string;
  production: string;
  graphics: string;
  art_direction: string;
  testing: string;
  pricing: "Gratuit" | "Payant";
  price_amount?: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  category: CategoryId;
  pitch: string;
  description: string;
  ai_tools: string[];
  creator_name: string;
  creator_slug: string;
  creator_id?: string | null;
  identity: TransparencyIdentity;
  cover_url?: string | null;
  cover_variant?: string | null;
  audio_url?: string | null;
  video_url?: string | null;
  project_url?: string | null;
  featured: boolean;
  status: ProjectStatus;
  votes_originality: number;
  votes_execution: number;
  votes_favorite: number;
  votes_potential: number;
  votes_technical: number;
  want_more_count: number;
  created_at: string;
}

export interface CommentItem {
  id: string;
  project_id: string;
  author_name: string;
  content: string;
  created_at: string;
  user_id?: string | null;
}

export interface AdminProfile {
  id: string;
  display_name: string;
  role: "creator" | "admin";
  banned: boolean;
  created_at: string;
}

export interface StorageCleanupItem {
  id: string;
  user_id?: string | null;
  bucket_id: string;
  file_path: string;
  reason: string;
  status: "open" | "resolved";
  attempts: number;
  created_at: string;
}

export interface PrivacyRequestItem {
  id: string;
  request_type: "acces" | "rectification" | "effacement" | "opposition" | "portabilite" | "autre";
  reply_email: string;
  message: string;
  status: "open" | "resolved";
  created_at: string;
}

export interface ReportItem {
  id: string;
  project_id: string;
  project_title?: string;
  reason: string;
  details: string;
  status: "open" | "resolved";
  created_at: string;
}

export interface CreatorProfile {
  slug: string;
  name: string;
  bio: string;
}

export interface AppUser {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  isBanned?: boolean;
}

export function getTotalCriteriaVotes(p: Project): number {
  return (
    (p.votes_originality || 0) +
    (p.votes_execution || 0) +
    (p.votes_favorite || 0) +
    (p.votes_potential || 0) +
    (p.votes_technical || 0)
  );
}

export function getTotalScore(p: Project): number {
  return (p.want_more_count || 0) + getTotalCriteriaVotes(p);
}

export function compareRanking(a: Project, b: Project): number {
  const d = getTotalScore(b) - getTotalScore(a);
  if (d !== 0) return d;
  const w = (b.want_more_count || 0) - (a.want_more_count || 0);
  if (w !== 0) return w;
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72) || "creation";
}

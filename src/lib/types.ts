export type CategoryId = "jeux" | "livres" | "images" | "musique" | "applis";

export type ProjectStatus = "pending" | "approved" | "rejected";

export type SortMode = "popular" | "featured" | "recent";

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
    id: "jeux",
    label: "Jeux",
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
    id: "musique",
    label: "Musique",
    color: "#10B981",
    glow: "rgba(16, 185, 129, 0.35)",
    softBg: "rgba(16, 185, 129, 0.14)",
    shortDesc: "Morceaux, bandes originales & ambiances",
  },
  {
    id: "applis",
    label: "Applis",
    color: "#06B6D4",
    glow: "rgba(6, 182, 212, 0.35)",
    softBg: "rgba(6, 182, 212, 0.14)",
    shortDesc: "Outils malins, utilitaires & expériences web",
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
) as Record<CategoryId, CategoryMeta>;

export interface Project {
  id: string;
  title: string;
  category: CategoryId;
  pitch: string;
  description: string;
  ai_tools: string[];
  creator_name: string;
  creator_id?: string | null;
  cover_url?: string | null;
  cover_variant?: string | null;
  audio_url?: string | null;
  project_url?: string | null;
  is_example: boolean;
  featured: boolean;
  status: ProjectStatus;
  votes: number;
  created_at: string;
}

export interface CommentItem {
  id: string;
  project_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface AppUser {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
}

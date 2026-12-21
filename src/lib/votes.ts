import type { Project, VoteType } from "./types";

const VOTER_ID_KEY = "atelier-ia-voter-id";
const VOTED_SET_KEY = "atelier-ia-votes-v2";

export function getOrCreateVoterId(): string {
  if (typeof window === "undefined") return "server";
  try {
    let id = window.localStorage.getItem(VOTER_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(VOTER_ID_KEY, id);
    }
    return id;
  } catch {
    return `v-fallback-${Date.now()}`;
  }
}

export function loadVotedKeys(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(VOTED_SET_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVotedKeys(keys: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VOTED_SET_KEY, JSON.stringify(keys));
  } catch {
    // ignore
  }
}

export function makeVoteKey(projectId: string, voteType: VoteType): string {
  return `${projectId}:${voteType}`;
}

export function voteTypeToField(
  voteType: VoteType
): keyof Pick<
  Project,
  | "votes_originality"
  | "votes_execution"
  | "votes_favorite"
  | "votes_potential"
  | "votes_technical"
  | "want_more_count"
> {
  switch (voteType) {
    case "originality":
      return "votes_originality";
    case "execution":
      return "votes_execution";
    case "favorite":
      return "votes_favorite";
    case "potential":
      return "votes_potential";
    case "technical":
      return "votes_technical";
    case "want_more":
      return "want_more_count";
  }
}

export const VOTE_ERROR_MESSAGE =
  "Impossible d'enregistrer votre vote pour le moment. Réessayez dans un instant.";

export function isVoteConfirmed(status: number): boolean {
  return status === 200;
}

export interface VoteToggleResult {
  ok?: boolean;
  voted?: boolean;
  counts?: Partial<Project> | null;
  demoDelta?: number;
}

// Applique la réponse serveur (compteurs exacts) ou un delta de secours (mode démo).
export function applyVoteResult<T extends Project>(
  project: T,
  voteType: VoteType,
  result: VoteToggleResult
): T {
  if (result.counts) return { ...project, ...result.counts };
  const field = voteTypeToField(voteType);
  const delta = result.voted ? 1 : -1;
  return { ...project, [field]: Math.max(0, (project[field] || 0) + delta) };
}

export function toggleKey(keys: string[], key: string, voted: boolean): string[] {
  const without = keys.filter((k) => k !== key);
  return voted ? [...without, key] : without;
}

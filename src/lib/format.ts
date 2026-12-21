import type { Project } from "./types";

const FREE_VALUES = new Set([
  "gratuit",
  "free",
  "0",
  "0€",
  "0 €",
  "0.0",
  "0,0",
  "0.00",
  "0,00",
  "0.00€",
  "0,00€",
  "0.00 €",
  "0,00 €",
  "0 eur",
  "0.00 eur",
  "0,00 eur",
]);

const NUMERIC_PRICE_RE = /^(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur|euros?)?$/i;

export function formatPrice(raw?: string | null): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "Gratuit";

  const normalized = trimmed.toLowerCase().replace(/\s+/g, " ");
  if (FREE_VALUES.has(normalized)) return "Gratuit";

  const match = trimmed.match(NUMERIC_PRICE_RE);
  if (match) {
    const num = Number(match[1].replace(",", "."));
    if (!Number.isFinite(num) || num <= 0) return "Gratuit";
    if (Number.isInteger(num)) return `${num} €`;
    return `${num.toFixed(2).replace(".", ",")} €`;
  }

  return trimmed;
}

export function formatProjectPrice(
  project: Pick<Project, "identity">
): string {
  const pricing = project.identity?.pricing || "Gratuit";
  if (pricing !== "Payant") return "Gratuit";
  const amount = project.identity?.price_amount?.trim();
  if (!amount) return "Payant";
  return formatPrice(amount);
}

export function getNumericPriceEur(
  project: Pick<Project, "identity">
): number | null {
  const pricing = project.identity?.pricing || "Gratuit";
  if (pricing !== "Payant") return 0;
  const amount = project.identity?.price_amount?.trim();
  if (!amount) return null;
  const normalized = amount.toLowerCase().replace(/\s+/g, " ");
  if (FREE_VALUES.has(normalized)) return 0;
  const match = amount.match(NUMERIC_PRICE_RE);
  if (!match) return null;
  const num = Number(match[1].replace(",", "."));
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function getProjectCtaLabel(
  project: Pick<Project, "category" | "identity" | "project_url">
): string {
  const isFree = formatProjectPrice(project) === "Gratuit";
  const url = (project.project_url || "").toLowerCase();

  switch (project.category) {
    case "jeux-video":
      if (isFree) return "Jouer gratuitement";
      if (url.includes("itch.io")) return "Acheter sur itch.io";
      return "Obtenir le jeu";
    case "musiques":
      return "Écouter la création";
    case "livres":
      return "Lire l'œuvre";
    case "videos":
      return "Voir la vidéo";
    case "applications":
      return "Essayer l'application";
    case "creations-3d":
      return "Voir le modèle 3D";
    case "jeux-de-societe":
      return "Découvrir le jeu";
    case "images":
    default:
      return "Découvrir le projet";
  }
}

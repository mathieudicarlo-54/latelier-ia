import { getSupabaseClient } from "./supabase";

export type MediaFolder = "covers" | "videos";

const IMAGE_MAX = 8 * 1024 * 1024;
const VIDEO_MAX = 50 * 1024 * 1024;
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

function safeFileName(name: string): string {
  const dot = name.lastIndexOf(".");
  const ext = dot > -1 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
  const stem = (dot > -1 ? name.slice(0, dot) : name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50) || "fichier";
  return `${stem}.${ext || "bin"}`;
}

/**
 * Envoie une image (max 8 Mo) ou une vidéo (MP4/WebM/MOV, max 50 Mo)
 * dans le bucket Supabase Storage "media" et renvoie son URL publique.
 * En mode démo (sans Supabase), renvoie une URL locale temporaire d'aperçu.
 */
export async function uploadMediaFile(file: File, folder: MediaFolder): Promise<string> {
  if (folder === "covers") {
    if (!file.type.startsWith("image/")) {
      throw new Error("Ce fichier n'est pas une image (PNG, JPG, WebP…).");
    }
    if (file.size > IMAGE_MAX) {
      throw new Error("Image trop lourde : 8 Mo maximum.");
    }
  } else {
    if (!VIDEO_TYPES.includes(file.type)) {
      throw new Error("Format vidéo non accepté : utilise un fichier MP4, WebM ou MOV.");
    }
    if (file.size > VIDEO_MAX) {
      throw new Error("Vidéo trop lourde : 50 Mo maximum. Pour une vidéo plus longue, mets plutôt un lien YouTube.");
    }
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return URL.createObjectURL(file);
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    throw new Error("Tu dois être connecté pour envoyer un fichier.");
  }

  // Chemin rangé par propriétaire : <userId>/<dossier>/<horodatage>-<nom>
  const path = `${sessionData.session.user.id}/${folder}/${Date.now()}-${safeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(path, file, { upsert: false, contentType: file.type, cacheControl: "3600" });

  if (error) {
    throw new Error(`L'envoi du fichier a échoué : ${error.message}`);
  }

  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return data.publicUrl;
}

import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const MEDIA_PUBLIC_MARKER = "/storage/v1/object/public/media/";

function extractMediaStoragePath(rawUrl?: string | null): string | null {
  const value = rawUrl?.trim();
  if (!value) return null;

  try {
    const parsed = new URL(value);
    const idx = parsed.pathname.indexOf(MEDIA_PUBLIC_MARKER);
    if (idx === -1) return null;
    const encodedPath = parsed.pathname.slice(idx + MEDIA_PUBLIC_MARKER.length);
    const decoded = decodeURIComponent(encodedPath).replace(/^\/+/, "");
    return decoded || null;
  } catch {
    const idx = value.indexOf(MEDIA_PUBLIC_MARKER);
    if (idx === -1) return null;
    const withoutQuery = value.slice(idx + MEDIA_PUBLIC_MARKER.length).split(/[?#]/)[0];
    try {
      const decoded = decodeURIComponent(withoutQuery).replace(/^\/+/, "");
      return decoded || null;
    } catch {
      return withoutQuery.replace(/^\/+/, "") || null;
    }
  }
}


// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AdminClient = SupabaseClient<any, any, any>;
type MediaBucket = ReturnType<AdminClient["storage"]["from"]>;

// Normalise un chemin Storage et refuse toute traversée de dossier
function normalizeStoragePath(p: string | null): string | null {
  if (!p) return null;
  const parts = p.split("/").filter((seg) => seg.length > 0);
  if (parts.length === 0 || parts.some((seg) => seg === ".." || seg === ".")) return null;
  return parts.join("/");
}

function namesFrom(rows: unknown): string[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((r) => normalizeStoragePath(typeof (r as { name?: unknown })?.name === "string" ? (r as { name: string }).name : null))
    .filter((n): n is string => Boolean(n));
}

// Fichiers du bucket "media" dont l'utilisateur est réellement propriétaire (storage.objects.owner_id / owner)
async function listOwnedMediaPaths(admin: AdminClient, userId: string): Promise<Set<string>> {
  const owned = new Set<string>();
  // 1) Fonction SQL dédiée (security definer, service_role uniquement) si elle est installée
  try {
    const { data, error } = await admin.rpc("list_owned_media_paths", { p_user_id: userId });
    if (!error) {
      namesFrom(data).forEach((n) => owned.add(n));
      return owned;
    }
  } catch {}
  // 2) Accès direct au schéma storage (owner_id en text, puis owner en uuid)
  for (const column of ["owner_id", "owner"]) {
    try {
      const { data, error } = await admin
        .schema("storage")
        .from("objects")
        .select("name")
        .eq("bucket_id", "media")
        .eq(column, userId);
      if (!error) namesFrom(data).forEach((n) => owned.add(n));
    } catch {}
  }
  return owned;
}

async function listFolderRecursive(bucket: MediaBucket, prefix: string, depth: number): Promise<string[]> {
  if (depth > 4) return [];
  const out: string[] = [];
  const { data } = await bucket.list(prefix, { limit: 1000 });
  for (const entry of data || []) {
    const full = `${prefix}/${entry.name}`;
    if (entry.id) out.push(full);
    else out.push(...(await listFolderRecursive(bucket, full, depth + 1)));
  }
  return out;
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  if (!token) {
    return NextResponse.json(
      { error: "Tu dois être connecté pour supprimer ton compte." },
      { status: 401 }
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    return NextResponse.json(
      {
        error:
          "La suppression de compte n'est pas disponible pour le moment (configuration serveur manquante).",
      },
      { status: 503 }
    );
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Identité vérifiée uniquement côté serveur à partir du jeton
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  const user = userData?.user;
  if (userError || !user) {
    return NextResponse.json(
      { error: "Session invalide ou expirée. Reconnecte-toi puis réessaie." },
      { status: 401 }
    );
  }

  // 1. Nettoyage Storage strictement limité aux fichiers appartenant à l'utilisateur (non bloquant)
  try {
    const bucket = admin.storage.from("media");
    const owned = await listOwnedMediaPaths(admin, user.id);
    const toRemove = new Set<string>(owned);

    // a) Dossier personnel <userId>/... (nouveau format d'upload), parcouru récursivement
    for (const p of await listFolderRecursive(bucket, user.id, 0)) toRemove.add(p);

    // b) Médias référencés par ses créations : supprimés UNIQUEMENT si la propriété est prouvée
    const { data: userProjects } = await admin
      .from("projects")
      .select("cover_url, video_url, audio_url")
      .eq("creator_id", user.id);
    for (const proj of userProjects || []) {
      for (const candidate of [proj.cover_url, proj.video_url, proj.audio_url]) {
        const storagePath = normalizeStoragePath(extractMediaStoragePath(candidate));
        if (!storagePath) continue;
        if (owned.has(storagePath) || storagePath.startsWith(`${user.id}/`)) {
          toRemove.add(storagePath);
        }
      }
    }

    const allPaths = Array.from(toRemove);
    for (let i = 0; i < allPaths.length; i += 100) {
      const chunk = allPaths.slice(i, i + 100);
      if (chunk.length > 0) await bucket.remove(chunk);
    }
  } catch {
    // Nettoyage best-effort : ne bloque jamais la suppression du compte
  }

  // 2. Créations (commentaires, votes et signalements liés suivent en cascade)
  const { error: projErr } = await admin
    .from("projects")
    .delete()
    .eq("creator_id", user.id);
  if (projErr) {
    return NextResponse.json(
      { error: "Impossible de supprimer tes créations. Réessaie dans un instant." },
      { status: 500 }
    );
  }

  // 3. Profil
  await admin.from("profiles").delete().eq("id", user.id);

  // 4. Compte d'authentification
  const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
  if (delErr) {
    return NextResponse.json(
      { error: "Impossible de supprimer ton compte pour le moment. Réessaie plus tard." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const MEDIA_PUBLIC_MARKER = "/storage/v1/object/public/media/";
const LIST_PAGE_SIZE = 1000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AdminClient = SupabaseClient<any, any, any>;
type MediaBucket = ReturnType<AdminClient["storage"]["from"]>;

function normalizeStoragePath(p: string | null): string | null {
  if (!p) return null;
  const parts = p.split("/").filter((seg) => seg.length > 0);
  if (parts.length === 0 || parts.some((seg) => seg === ".." || seg === ".")) {
    return null;
  }
  return parts.join("/");
}

function extractMediaStoragePath(rawUrl?: string | null): string | null {
  const value = rawUrl?.trim();
  if (!value) return null;

  try {
    const parsed = new URL(value);
    const idx = parsed.pathname.indexOf(MEDIA_PUBLIC_MARKER);
    if (idx === -1) return null;
    const encodedPath = parsed.pathname.slice(idx + MEDIA_PUBLIC_MARKER.length);
    return normalizeStoragePath(decodeURIComponent(encodedPath));
  } catch {
    const idx = value.indexOf(MEDIA_PUBLIC_MARKER);
    if (idx === -1) return null;
    const withoutQuery = value
      .slice(idx + MEDIA_PUBLIC_MARKER.length)
      .split(/[?#]/)[0];
    try {
      return normalizeStoragePath(decodeURIComponent(withoutQuery));
    } catch {
      return normalizeStoragePath(withoutQuery);
    }
  }
}

function namesFrom(rows: unknown): string[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((r) =>
      normalizeStoragePath(
        typeof (r as { name?: unknown })?.name === "string"
          ? (r as { name: string }).name
          : null
      )
    )
    .filter((n): n is string => Boolean(n));
}

async function listOwnedMediaPathsStrict(
  admin: AdminClient,
  userId: string,
  listingErrors: string[]
): Promise<{ owned: Set<string>; rpcAvailable: boolean }> {
  const owned = new Set<string>();
  try {
    const { data, error } = await admin.rpc("list_owned_media_paths", {
      p_user_id: userId,
    });
    if (!error) {
      namesFrom(data).forEach((n) => owned.add(n));
      return { owned, rpcAvailable: true };
    }
    const msg = `RPC list_owned_media_paths en échec : ${error.message}`;
    listingErrors.push(msg);
    console.error("[account/delete]", msg);
  } catch (err) {
    const msg = `Exception RPC list_owned_media_paths : ${err instanceof Error ? err.message : String(err)}`;
    listingErrors.push(msg);
    console.error("[account/delete]", msg);
  }
  return { owned, rpcAvailable: false };
}

async function listUserPrefixRecursivePaginated(
  bucket: MediaBucket,
  userId: string,
  prefix: string,
  depth: number,
  listingErrors: string[]
): Promise<string[]> {
  if (depth > 4) return [];
  const out: string[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await bucket.list(prefix, {
      limit: LIST_PAGE_SIZE,
      offset,
    });
    if (error) {
      const msg = `Echec listage Storage ("${prefix}", offset=${offset}) : ${error.message}`;
      listingErrors.push(msg);
      console.error("[account/delete]", msg);
      break;
    }

    const batch = data || [];
    for (const entry of batch) {
      const normalized = normalizeStoragePath(`${prefix}/${entry.name}`);
      if (!normalized || !normalized.startsWith(`${userId}/`)) continue;
      if (entry.id) {
        out.push(normalized);
      } else {
        out.push(
          ...(await listUserPrefixRecursivePaginated(
            bucket,
            userId,
            normalized,
            depth + 1,
            listingErrors
          ))
        );
      }
    }

    if (batch.length < LIST_PAGE_SIZE) break;
    offset += batch.length;
  }

  return out;
}

export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(req, {
    route: "api:account-delete",
    limit: 5,
    windowMs: 10 * 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error:
          "Trop de tentatives de suppression de compte. Merci de réessayer dans quelques minutes.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSec) },
      }
    );
  }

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

  // 1. Nettoyage Storage strictement limité aux fichiers appartenant à l'utilisateur
  let removedCount = 0;
  let failedCount = 0;
  const listingErrors: string[] = [];
  let remainingFailed: string[] = [];

  try {
    const bucket = admin.storage.from("media");
    const { owned, rpcAvailable } = await listOwnedMediaPathsStrict(
      admin,
      user.id,
      listingErrors
    );
    const toRemove = new Set<string>(owned);

    // Parcours paginé (> 1000 fichiers) et récursif du dossier personnel <userId>/
    const prefixFiles = await listUserPrefixRecursivePaginated(
      bucket,
      user.id,
      user.id,
      0,
      listingErrors
    );
    for (const p of prefixFiles) {
      if (!rpcAvailable || owned.has(p) || p.startsWith(`${user.id}/`)) {
        toRemove.add(p);
      }
    }

    // Médias cités dans les projets : supprimés UNIQUEMENT si propriété vérifiée
    const { data: userProjects, error: projSelectErr } = await admin
      .from("projects")
      .select("cover_url, video_url, audio_url")
      .eq("creator_id", user.id);

    if (projSelectErr) {
      const msg = `Echec lecture URLs projets : ${projSelectErr.message}`;
      listingErrors.push(msg);
      console.error("[account/delete]", msg);
    }

    for (const proj of userProjects || []) {
      for (const candidate of [proj.cover_url, proj.video_url, proj.audio_url]) {
        const storagePath = extractMediaStoragePath(candidate);
        if (!storagePath) continue;
        const isOwnedByDb = owned.has(storagePath);
        const isStrictlyUnderUserPrefix =
          !rpcAvailable && storagePath.startsWith(`${user.id}/`);
        if (isOwnedByDb || isStrictlyUnderUserPrefix) {
          toRemove.add(storagePath);
        }
      }
    }

    const removeBatch = async (
      paths: string[]
    ): Promise<{ removed: number; failedPaths: string[] }> => {
      let removed = 0;
      const failedPaths: string[] = [];
      for (let i = 0; i < paths.length; i += 100) {
        const chunk = paths.slice(i, i + 100);
        if (chunk.length === 0) continue;
        const { data: removedRows, error: removeErr } = await bucket.remove(chunk);
        if (removeErr) {
          failedPaths.push(...chunk);
          console.error(
            `[account/delete] Echec suppression lot Storage (${chunk.length} fichiers) pour ${user.id}:`,
            removeErr.message
          );
        } else if (Array.isArray(removedRows)) {
          const removedSet = new Set(
            removedRows
              .map((r) =>
                typeof (r as { name?: unknown })?.name === "string"
                  ? (r as { name: string }).name
                  : ""
              )
              .filter(Boolean)
          );
          removed += removedRows.length;
          if (removedRows.length < chunk.length) {
            for (const p of chunk) {
              if (!removedSet.has(p)) failedPaths.push(p);
            }
          }
        } else {
          removed += chunk.length;
        }
      }
      return { removed, failedPaths };
    };

    const allPaths = Array.from(toRemove);
    const firstPass = await removeBatch(allPaths);
    removedCount += firstPass.removed;

    remainingFailed = firstPass.failedPaths;
    if (remainingFailed.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const retryPass = await removeBatch(remainingFailed);
      removedCount += retryPass.removed;
      remainingFailed = retryPass.failedPaths;
    }

    if (remainingFailed.length > 0) {
      failedCount += remainingFailed.length;
      console.error(
        `[account/delete] Nettoyage Storage incomplet après nouvelle tentative pour ${user.id} (${remainingFailed.length} fichier(s)):`,
        remainingFailed
      );
    }
  } catch (err) {
    const msg = `Erreur inattendue nettoyage Storage : ${err instanceof Error ? err.message : String(err)}`;
    listingErrors.push(msg);
    failedCount += 1;
    console.error(`[account/delete] ${msg}`);
  }

  // Enregistrer tout échec de listage ou de suppression dans la file persistante admin
  const queueRows: Array<{
    user_id: string;
    bucket_id: string;
    file_path: string;
    reason: string;
    status: "open";
    attempts: number;
  }> = [];

  for (const failedPath of remainingFailed) {
    queueRows.push({
      user_id: user.id,
      bucket_id: "media",
      file_path: failedPath,
      reason: "Echec suppression Storage après 2 tentatives",
      status: "open",
      attempts: 2,
    });
  }
  if (listingErrors.length > 0) {
    queueRows.push({
      user_id: user.id,
      bucket_id: "media",
      file_path: `__prefix__:${user.id}/`,
      reason: listingErrors.join(" | ").slice(0, 800),
      status: "open",
      attempts: 1,
    });
  }

  if (queueRows.length > 0) {
    try {
      const { error: queueErr } = await admin
        .from("storage_cleanup_queue")
        .insert(queueRows);
      if (queueErr) {
        console.error(
          "[account/delete] Impossible d'enregistrer dans storage_cleanup_queue :",
          queueErr.message
        );
      }
    } catch (err) {
      console.error("[account/delete] Exception storage_cleanup_queue :", err);
    }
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

  const listingFailed = listingErrors.length > 0;
  return NextResponse.json({
    ok: true,
    storageCleanup: {
      removedCount,
      failedCount,
      listingFailed,
      pendingManualCleanup: failedCount > 0 || listingFailed,
    },
  });
}

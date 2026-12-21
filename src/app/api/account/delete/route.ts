import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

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

  // 1. Nettoyage complet Storage (URLs exactes des créations + préfixes userId, non bloquant)
  try {
    const pathsToRemove = new Set<string>();

    const { data: userProjects } = await admin
      .from("projects")
      .select("cover_url, video_url, audio_url")
      .eq("creator_id", user.id);

    for (const proj of userProjects || []) {
      const candidates = [proj.cover_url, proj.video_url, proj.audio_url];
      for (const candidate of candidates) {
        const storagePath = extractMediaStoragePath(candidate);
        if (storagePath) pathsToRemove.add(storagePath);
      }
    }

    const bucket = admin.storage.from("media");
    const { data: roots } = await bucket.list("", { limit: 100 });
    const folders = (roots || []).filter((e) => !e.id).map((e) => e.name);
    for (const folder of folders) {
      const { data: files } = await bucket.list(folder, {
        limit: 1000,
        search: user.id,
      });
      for (const f of files || []) {
        if (f.id && (f.name.startsWith(user.id) || folder === user.id)) {
          pathsToRemove.add(`${folder}/${f.name}`);
        }
      }
    }

    const allPaths = Array.from(pathsToRemove);
    for (let i = 0; i < allPaths.length; i += 100) {
      const chunk = allPaths.slice(i, i + 100);
      if (chunk.length > 0) {
        await bucket.remove(chunk);
      }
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

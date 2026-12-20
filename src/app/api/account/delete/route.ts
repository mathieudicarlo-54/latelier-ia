import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  if (!token) {
    return NextResponse.json({ error: "Tu dois être connecté pour supprimer ton compte." }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    return NextResponse.json(
      { error: "La suppression de compte n'est pas disponible pour le moment (configuration serveur manquante)." },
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
    return NextResponse.json({ error: "Session invalide ou expirée. Reconnecte-toi puis réessaie." }, { status: 401 });
  }

  // 1. Fichiers Storage (non bloquant) : chemins "<dossier>/<userId>-..."
  try {
    const bucket = admin.storage.from("media");
    const { data: roots } = await bucket.list("", { limit: 100 });
    const folders = (roots || []).filter((e) => !e.id).map((e) => e.name);
    for (const folder of folders) {
      const { data: files } = await bucket.list(folder, { limit: 1000, search: user.id });
      const paths = (files || [])
        .filter((f) => f.name.startsWith(user.id))
        .map((f) => `${folder}/${f.name}`);
      if (paths.length) await bucket.remove(paths);
    }
  } catch {
    // Nettoyage best-effort : ne bloque jamais la suppression du compte
  }

  // 2. Créations (commentaires, votes et signalements liés suivent en cascade)
  const { error: projErr } = await admin.from("projects").delete().eq("creator_id", user.id);
  if (projErr) {
    return NextResponse.json({ error: "Impossible de supprimer tes créations. Réessaie dans un instant." }, { status: 500 });
  }

  // 3. Profil
  await admin.from("profiles").delete().eq("id", user.id);

  // 4. Compte d'authentification
  const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
  if (delErr) {
    return NextResponse.json({ error: "Impossible de supprimer ton compte pour le moment. Réessaie plus tard." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

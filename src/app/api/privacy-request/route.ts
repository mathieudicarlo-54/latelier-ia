import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set([
  "acces",
  "rectification",
  "effacement",
  "opposition",
  "portabilite",
  "autre",
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(req, {
    route: "api:privacy-request",
    limit: 5,
    windowMs: 60 * 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error:
          "Trop de demandes envoyées récemment. Merci de patienter avant de réessayer.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSec) },
      }
    );
  }

  let body: { requestType?: string; replyEmail?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const requestType = (body.requestType || "").trim();
  const replyEmail = (body.replyEmail || "").trim().toLowerCase();
  const message = (body.message || "").trim();

  if (!ALLOWED_TYPES.has(requestType)) {
    return NextResponse.json(
      { error: "Type de demande RGPD invalide." },
      { status: 400 }
    );
  }
  if (!EMAIL_RE.test(replyEmail) || replyEmail.length > 160) {
    return NextResponse.json(
      { error: "Merci d'indiquer une adresse e-mail de réponse valide." },
      { status: 400 }
    );
  }
  if (message.length < 10 || message.length > 2000) {
    return NextResponse.json(
      {
        error:
          "Merci de préciser ta demande (entre 10 et 2 000 caractères).",
      },
      { status: 400 }
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) {
    return NextResponse.json(
      {
        error:
          "Le formulaire RGPD est temporairement indisponible (configuration serveur manquante).",
      },
      { status: 503 }
    );
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error } = await supabase.from("privacy_requests").insert({
    request_type: requestType,
    reply_email: replyEmail,
    message,
    status: "open",
  });

  if (error) {
    console.error("[api/privacy-request] Insert error:", error.message);
    return NextResponse.json(
      {
        error:
          "Impossible d'enregistrer ta demande pour le moment. Réessaie dans quelques instants.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}

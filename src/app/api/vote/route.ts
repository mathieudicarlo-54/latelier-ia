import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/rateLimit";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { VoteType } from "@/lib/types";

const ALLOWED_VOTE_TYPES = new Set<VoteType>([
  "originality",
  "execution",
  "favorite",
  "potential",
  "technical",
  "want_more",
]);

const COOKIE_NAME = "latelier_voter";
const DEV_FALLBACK_VOTE_SECRET = "atelier-ia-local-vote-secret-v21";

// Registre en mémoire pour le mode démo locale (sans Supabase)
const demoVotesRegistry = new Set<string>();

function getVoteSecret(): string | null {
  const configured = process.env.VOTE_SECRET?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") return null;
  return DEV_FALLBACK_VOTE_SECRET;
}

function signToken(token: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(token)
    .digest("hex")
    .slice(0, 32);
}

function verifySignedCookie(raw: string | undefined, secret: string): string | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [token, sig] = parts;
  if (!token || !sig) return null;
  const expected = signToken(token, secret);
  if (sig.length !== expected.length) return null;
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
      ? token
      : null;
  } catch {
    return null;
  }
}

function extractClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown-ip";
}

export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(req, {
    route: "api:vote",
    limit: 30,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error:
          "Trop de votes envoyés en peu de temps. Merci de patienter quelques secondes avant de réessayer.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSec) },
      }
    );
  }

  const voteSecret = getVoteSecret();
  if (!voteSecret) {
    return NextResponse.json(
      {
        error:
          "Le service de vote est temporairement indisponible (configuration serveur manquante).",
      },
      { status: 503 }
    );
  }

  let body: { projectId?: string; voteType?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide" }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId.trim() : "";
  const voteType = body.voteType as VoteType;

  if (!projectId || !ALLOWED_VOTE_TYPES.has(voteType)) {
    return NextResponse.json(
      { error: "Paramètres projectId ou voteType invalides" },
      { status: 400 }
    );
  }

  // 1. Déterminer l'identifiant du votant côté serveur
  let voterId: string | null = null;
  let cookieToSet: string | null = null;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (bearerToken && isSupabaseConfigured()) {
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false },
    });
    const { data } = await authClient.auth.getUser(bearerToken);
    if (data.user?.id) {
      voterId = `user:${data.user.id}`;
    }
  }

  if (!voterId) {
    let cookieToken = verifySignedCookie(
      req.cookies.get(COOKIE_NAME)?.value,
      voteSecret
    );
    if (!cookieToken) {
      cookieToken = crypto.randomUUID();
      cookieToSet = `${cookieToken}.${signToken(cookieToken, voteSecret)}`;
    }
    const ip = extractClientIp(req);
    const ua = req.headers.get("user-agent") || "unknown-ua";
    const hash = crypto
      .createHash("sha256")
      .update(`${voteSecret}|${ip}|${ua}|${cookieToken}`)
      .digest("hex");
    voterId = `guest:${hash}`;
  }

  const attachCookie = (res: NextResponse) => {
    if (cookieToSet) {
      res.cookies.set({
        name: COOKIE_NAME,
        value: cookieToSet,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  };

  // 2. Mode Supabase réel
  if (isSupabaseConfigured()) {
    const serverKey = serviceRoleKey || anonKey;
    const serverClient = createClient(supabaseUrl, serverKey, {
      auth: { persistSession: false },
    });

    const { data, error } = await serverClient.rpc("toggle_project_vote", {
      p_project_id: projectId,
      p_voter_id: voterId,
      p_vote_type: voteType,
    });

    if (error) {
      return attachCookie(
        NextResponse.json(
          { error: "Impossible d'enregistrer le vote" },
          { status: 500 }
        )
      );
    }

    const payload = (data || {}) as {
      voted?: boolean;
      counts?: Record<string, number>;
    };

    return attachCookie(
      NextResponse.json(
        { ok: true, voted: payload.voted === true, counts: payload.counts || null },
        { status: 200 }
      )
    );
  }

  // 3. Mode démo locale (sans Supabase) : bascule cocher / décocher
  const demoKey = voterId + ":" + projectId + ":" + voteType;
  let voted: boolean;
  if (demoVotesRegistry.has(demoKey)) {
    demoVotesRegistry.delete(demoKey);
    voted = false;
  } else {
    demoVotesRegistry.add(demoKey);
    voted = true;
  }

  // Pas de compteur serveur en démo : le client applique un delta de secours.
  return attachCookie(
    NextResponse.json(
      { ok: true, voted, counts: null, demoDelta: voted ? 1 : -1 },
      { status: 200 }
    )
  );
}

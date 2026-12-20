import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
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
const VOTE_SECRET =
  process.env.VOTE_SECRET?.trim() || "atelier-ia-local-vote-secret-v21";

// Registre en mémoire pour le mode démo locale (sans Supabase)
const demoVotesRegistry = new Set<string>();
const demoCountsMap = new Map<
  string,
  Record<
    | "votes_originality"
    | "votes_execution"
    | "votes_favorite"
    | "votes_potential"
    | "votes_technical"
    | "want_more_count",
    number
  >
>();

function signToken(token: string): string {
  return crypto
    .createHmac("sha256", VOTE_SECRET)
    .update(token)
    .digest("hex")
    .slice(0, 32);
}

function verifySignedCookie(raw: string | undefined): string | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [token, sig] = parts;
  if (!token || !sig) return null;
  const expected = signToken(token);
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

function fieldForVoteType(
  voteType: VoteType
):
  | "votes_originality"
  | "votes_execution"
  | "votes_favorite"
  | "votes_potential"
  | "votes_technical"
  | "want_more_count" {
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

export async function POST(req: NextRequest) {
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
    let cookieToken = verifySignedCookie(req.cookies.get(COOKIE_NAME)?.value);
    if (!cookieToken) {
      cookieToken = crypto.randomUUID();
      cookieToSet = `${cookieToken}.${signToken(cookieToken)}`;
    }
    const ip = extractClientIp(req);
    const ua = req.headers.get("user-agent") || "unknown-ua";
    const hash = crypto
      .createHash("sha256")
      .update(`${VOTE_SECRET}|${ip}|${ua}|${cookieToken}`)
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

    const { data, error } = await serverClient.rpc("cast_project_vote", {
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
      alreadyVoted?: boolean;
      counts?: Record<string, number>;
    };

    if (payload.alreadyVoted) {
      return attachCookie(
        NextResponse.json(
          {
            alreadyVoted: true,
            counts: payload.counts || null,
            message: "Tu as déjà voté sur ce critère pour cette création.",
          },
          { status: 409 }
        )
      );
    }

    return attachCookie(
      NextResponse.json(
        {
          alreadyVoted: false,
          counts: payload.counts || null,
        },
        { status: 200 }
      )
    );
  }

  // 3. Mode démo locale (sans Supabase) : blocage double vote côté serveur
  const demoKey = `${voterId}:${projectId}:${voteType}`;
  const existingCounts = demoCountsMap.get(projectId) || {
    votes_originality: 0,
    votes_execution: 0,
    votes_favorite: 0,
    votes_potential: 0,
    votes_technical: 0,
    want_more_count: 0,
  };

  if (demoVotesRegistry.has(demoKey)) {
    return attachCookie(
      NextResponse.json(
        {
          alreadyVoted: true,
          counts: existingCounts,
          message: "Tu as déjà voté sur ce critère pour cette création.",
        },
        { status: 409 }
      )
    );
  }

  demoVotesRegistry.add(demoKey);
  const field = fieldForVoteType(voteType);
  existingCounts[field] = (existingCounts[field] || 0) + 1;
  demoCountsMap.set(projectId, existingCounts);

  return attachCookie(
    NextResponse.json(
      {
        alreadyVoted: false,
        counts: existingCounts,
      },
      { status: 200 }
    )
  );
}

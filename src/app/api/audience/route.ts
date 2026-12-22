import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { type NextRequest } from "next/server";
import { getClientIp, checkRateLimit } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const end = (status: number) => new Response(null, { status });
  if (req.headers.get("origin") !== "https://www.songevia.com" ||
      req.nextUrl.hostname !== "www.songevia.com" ||
      req.headers.get("content-type") !== "application/json") return end(403);
  if (req.headers.get("dnt") === "1" || /bot|spider|crawler|preview/i.test(req.headers.get("user-agent") || "")) return end(204);
  if (Number(req.headers.get("content-length") || Infinity) > 1024) return end(413);
  const event = await req.json().catch(() => null);
  const source = event?.source ?? null;
  const slug = event?.slug ?? null;
  if ((!source && !slug) || (source !== null && (typeof source !== "string" || source.length > 32)) ||
      (slug !== null && (typeof slug !== "string" || !/^[a-z0-9_-]{1,200}$/i.test(slug)))) return end(400);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!key || !url) return end(503);
  const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  if (!(await checkRateLimit(req, { route: "audience-"+day, limit: 50, windowMs: 60000 })).allowed) return end(429);
  const ip = getClientIp(req);
  // One bit per daily network bucket. No address or individual event stored.
  const slot = source && ip !== "unknown-ip" ? createHmac("sha256", key)
    .update("audience:"+day+":"+ip).digest().readUInt16BE() : null;
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await db.rpc("record_audience", { p_source: source, p_slug: slug, p_slot: slot });
  return end(error ? 503 : 204);
}

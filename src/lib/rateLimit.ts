import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();
let lastCleanupAt = Date.now();
const CLEANUP_INTERVAL_MS = 60_000;
const MAX_TRACKED_KEYS = 5_000;

export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown-ip";
}

function hashKey(route: string, ip: string): string {
  return crypto
    .createHash("sha256")
    .update(`${route}|${ip}`)
    .digest("hex")
    .slice(0, 32);
}

function maybeCleanup(now: number, maxWindowMs: number) {
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS && buckets.size < MAX_TRACKED_KEYS) {
    return;
  }
  lastCleanupAt = now;
  for (const [key, entry] of buckets.entries()) {
    const kept = entry.timestamps.filter((t) => now - t < maxWindowMs);
    if (kept.length === 0) buckets.delete(key);
    else entry.timestamps = kept;
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

function checkRateLimitInMemory(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  maybeCleanup(now, Math.max(windowMs, 10 * 60_000));

  const entry = buckets.get(key) || { timestamps: [] };
  const cutoff = now - windowMs;
  const recent = entry.timestamps.filter((t) => t > cutoff);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    entry.timestamps = recent;
    buckets.set(key, entry);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  recent.push(now);
  entry.timestamps = recent;
  buckets.set(key, entry);
  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSec: 0,
  };
}

/**
 * Rate limiting distribué via Supabase (public.check_rate_limit) sur toutes les instances Vercel,
 * avec repli automatique en mémoire si la RPC n'est pas encore installée en production.
 */
export async function checkRateLimit(
  req: NextRequest,
  opts: { route: string; limit: number; windowMs: number }
): Promise<RateLimitResult> {
  const key = `${opts.route}:${hashKey(opts.route, getClientIp(req))}`;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (url && serviceRoleKey) {
    try {
      const admin = createClient(url, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const windowSeconds = Math.max(1, Math.ceil(opts.windowMs / 1000));
      const { data, error } = await admin.rpc("check_rate_limit", {
        p_key: key,
        p_limit: opts.limit,
        p_window_seconds: windowSeconds,
      });
      if (!error && data && typeof data === "object") {
        const payload = data as {
          allowed?: boolean;
          remaining?: number;
          retryAfterSec?: number;
        };
        if (typeof payload.allowed === "boolean") {
          return {
            allowed: payload.allowed,
            remaining: Number(payload.remaining ?? 0),
            retryAfterSec: Number(payload.retryAfterSec ?? 0),
          };
        }
      }
    } catch {
      // Repli transparent en mémoire si la RPC n'est pas encore déployée
    }
  }

  return checkRateLimitInMemory(key, opts.limit, opts.windowMs);
}

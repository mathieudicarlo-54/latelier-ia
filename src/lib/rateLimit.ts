import crypto from "crypto";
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

export function checkRateLimit(
  req: NextRequest,
  opts: { route: string; limit: number; windowMs: number }
): RateLimitResult {
  const now = Date.now();
  maybeCleanup(now, Math.max(opts.windowMs, 10 * 60_000));

  const key = hashKey(opts.route, getClientIp(req));
  const entry = buckets.get(key) || { timestamps: [] };
  const cutoff = now - opts.windowMs;
  const recent = entry.timestamps.filter((t) => t > cutoff);

  if (recent.length >= opts.limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + opts.windowMs - now) / 1000));
    entry.timestamps = recent;
    buckets.set(key, entry);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  recent.push(now);
  entry.timestamps = recent;
  buckets.set(key, entry);
  return {
    allowed: true,
    remaining: Math.max(0, opts.limit - recent.length),
    retryAfterSec: 0,
  };
}

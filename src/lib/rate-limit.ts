/**
 * JURIS — best-effort rate limiting for the AI-consuming endpoints.
 *
 * Protects the application owner's Gemini quota from accidental loops and
 * third-party abuse bursts. Per-key sliding windows (per-minute and per-day).
 *
 * Serverless caveat: counters live in module memory, so every cold start
 * begins with fresh counters — this is a tripwire, not a hard global
 * guarantee. It is deliberately dependency-free (no external service or
 * paid tier needed). For a single-user personal app this is a reasonable,
 * proportionate control; an obscure URL is never the only protection.
 */

export interface RateLimitOptions {
  perMinute?: number;
  perDay?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
  remainingMinute: number;
  remainingDay: number;
}

interface Counters {
  minuteStart: number;
  minuteCount: number;
  dayStart: number;
  dayCount: number;
}

const buckets = new Map<string, Counters>();
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * 60_000;
const MAX_BUCKETS = 10_000; // simple memory guard

function envInt(key: string, fallback: number): number {
  const v = Number(process.env[key]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

/**
 * Register one request for `key` and decide whether it is allowed.
 * Limits can be tuned per environment: AI_RATE_LIMIT_PER_MINUTE /
 * AI_RATE_LIMIT_PER_DAY (both optional; the call-site defaults apply).
 */
export function checkRateLimit(key: string, opts: RateLimitOptions = {}): RateLimitResult {
  const perMinute = envInt("AI_RATE_LIMIT_PER_MINUTE", opts.perMinute ?? 12);
  const perDay = envInt("AI_RATE_LIMIT_PER_DAY", opts.perDay ?? 200);
  const now = Date.now();

  let c = buckets.get(key);
  if (!c) {
    if (buckets.size >= MAX_BUCKETS) buckets.clear();
    c = { minuteStart: now, minuteCount: 0, dayStart: now, dayCount: 0 };
    buckets.set(key, c);
  }
  if (now - c.minuteStart >= MINUTE_MS) {
    c.minuteStart = now;
    c.minuteCount = 0;
  }
  if (now - c.dayStart >= DAY_MS) {
    c.dayStart = now;
    c.dayCount = 0;
  }

  c.minuteCount += 1;
  c.dayCount += 1;

  const remainingMinute = Math.max(0, perMinute - c.minuteCount);
  const remainingDay = Math.max(0, perDay - c.dayCount);

  if (c.minuteCount > perMinute || c.dayCount > perDay) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil(
        ((c.minuteCount > perMinute ? c.minuteStart + MINUTE_MS : c.dayStart + DAY_MS) - now) /
          1000
      )
    );
    return { allowed: false, retryAfterSec, remainingMinute, remainingDay };
  }
  return { allowed: true, retryAfterSec: 0, remainingMinute, remainingDay };
}

/**
 * Best-effort client IP. On Vercel `x-forwarded-for` is set by the platform
 * (client-supplied values are stripped), so it cannot be spoofed there.
 */
export function clientIpFrom(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Test seam: clears all counters. Not used in production code paths. */
export function resetRateLimits(): void {
  buckets.clear();
}

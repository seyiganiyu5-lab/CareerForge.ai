/**
 * Rate limiter for API routes, kept in the database so every server copy
 * (Vercel runs many) shares the same counts.
 */
import { db } from '@/lib/db';

export interface RateLimitOptions {
  /** Maximum number of requests allowed in the window */
  maxRequests: number;
  /** Time window in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Count one request for `identifier` and say whether it is within the limit.
 * One atomic statement, so two servers counting at once can't both slip through.
 */
export async function rateLimit(
  identifier: string,
  options: RateLimitOptions = { maxRequests: 3, windowMs: 60 * 1000 }
): Promise<RateLimitResult> {
  try {
    const ms = Math.round(options.windowMs);
    const [row] = await db.$queryRaw<{ hits: number; reset_at: Date }[]>`
      INSERT INTO "RateLimit" ("key", "hits", "reset_at")
      VALUES (${identifier}, 1, now() + ${ms} * interval '1 millisecond')
      ON CONFLICT ("key") DO UPDATE SET
        "hits"     = CASE WHEN "RateLimit"."reset_at" <= now() THEN 1 ELSE "RateLimit"."hits" + 1 END,
        "reset_at" = CASE WHEN "RateLimit"."reset_at" <= now() THEN EXCLUDED."reset_at" ELSE "RateLimit"."reset_at" END
      RETURNING "hits", "reset_at"`;

    // Now and then, clear counters that ended over a day ago
    if (Math.random() < 0.01) {
      db.$executeRaw`DELETE FROM "RateLimit" WHERE "reset_at" < now() - interval '1 day'`.catch(() => {});
    }

    return {
      success: row.hits <= options.maxRequests,
      remaining: Math.max(0, options.maxRequests - row.hits),
      resetAt: row.reset_at.getTime(),
    };
  } catch (error) {
    // Database unreachable: let the request through rather than lock everyone out
    console.error('Rate limit check failed:', error);
    return { success: true, remaining: options.maxRequests, resetAt: Date.now() + options.windowMs };
  }
}

/**
 * Get client IP from request headers.
 * On Vercel, x-forwarded-for is set by Vercel itself, so its first entry is the visitor.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown';
}

/** Repeated tries from one IP or on one account: a 429 Response, else null. */
export async function tooManyAttempts(keys: [key: string, max: number][], windowMs = 15 * 60_000): Promise<Response | null> {
  // Check every key so each attempt counts against all of them
  const results = await Promise.all(keys.map(([key, max]) => rateLimit(key, { maxRequests: max, windowMs })));
  return results.some((r) => !r.success)
    ? Response.json({ success: false, error: 'Too many attempts. Please wait a few minutes and try again.' }, { status: 429 })
    : null;
}

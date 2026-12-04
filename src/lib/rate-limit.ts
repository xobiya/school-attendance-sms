/**
 * In-memory sliding-window rate limiter for login attempts.
 * Keyed by normalized email (or IP+email) to mitigate brute-force attacks.
 */

type AttemptBucket = {
  timestamps: number[];
};

const buckets = new Map<string, AttemptBucket>();

export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export function checkRateLimit(
  key: string,
  maxAttempts: number = LOGIN_MAX_ATTEMPTS,
  windowMs: number = LOGIN_WINDOW_MS
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const normalizedKey = key.trim().toLowerCase();
  const now = Date.now();
  const cutoff = now - windowMs;

  const bucket = buckets.get(normalizedKey) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= maxAttempts) {
    const oldest = bucket.timestamps[0]!;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(normalizedKey, bucket);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  buckets.set(normalizedKey, bucket);
  return {
    allowed: true,
    remaining: maxAttempts - bucket.timestamps.length,
    retryAfterSeconds: 0,
  };
}

export function recordFailedLoginAttempt(key: string): void {
  const normalizedKey = key.trim().toLowerCase();
  const now = Date.now();
  const cutoff = now - LOGIN_WINDOW_MS;
  const bucket = buckets.get(normalizedKey) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
  bucket.timestamps.push(now);
  buckets.set(normalizedKey, bucket);
}

export function clearLoginAttempts(key: string): void {
  buckets.delete(key.trim().toLowerCase());
}

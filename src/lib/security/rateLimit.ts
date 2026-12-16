/**
 * Bounded in-memory fixed-window rate limiter for a single-instance MVP.
 * Production deployments should replace this implementation with a shared store.
 */
interface Bucket {
  count: number;
  windowStart: number;
  lastSeen: number;
}

export interface RateLimiter {
  check(key: string): { allowed: boolean; remaining: number; retryAfterMs: number };
}

class InMemoryRateLimiter implements RateLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly maxBuckets: number
  ) {}

  check(key: string) {
    const now = Date.now();
    this.cleanup(now);

    let bucket = this.buckets.get(key);
    if (!bucket && this.buckets.size >= this.maxBuckets) this.evictOldest();

    if (!bucket || now - bucket.windowStart >= this.windowMs) {
      bucket = { count: 1, windowStart: now, lastSeen: now };
      this.buckets.set(key, bucket);
      return { allowed: true, remaining: this.max - 1, retryAfterMs: 0 };
    }

    bucket.lastSeen = now;
    if (bucket.count >= this.max) {
      return { allowed: false, remaining: 0, retryAfterMs: this.windowMs - (now - bucket.windowStart) };
    }

    bucket.count += 1;
    return { allowed: true, remaining: this.max - bucket.count, retryAfterMs: 0 };
  }

  private cleanup(now: number) {
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.lastSeen > this.windowMs * 2) this.buckets.delete(key);
    }
  }

  private evictOldest() {
    let oldestKey: string | undefined;
    let oldestSeen = Infinity;
    for (const [key, bucket] of this.buckets) {
      if (bucket.lastSeen < oldestSeen) {
        oldestSeen = bucket.lastSeen;
        oldestKey = key;
      }
    }
    if (oldestKey) this.buckets.delete(oldestKey);
  }
}

const MAX = Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 20);
const WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000);
const MAX_BUCKETS = Number(process.env.RATE_LIMIT_MAX_BUCKETS ?? 10_000);

export const analyzeRateLimiter: RateLimiter = new InMemoryRateLimiter(MAX, WINDOW_MS, MAX_BUCKETS);

export function getClientKey(headers: Headers): string {
  // Forwarded IP headers are only trustworthy when a known reverse proxy strips
  // user-supplied values and injects its own canonical value.
  if (process.env.TRUST_PROXY === 'true') {
    const forwarded = headers.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0]?.trim() || 'anonymous';
    return headers.get('x-real-ip')?.trim() || 'anonymous';
  }

  // Local/direct deployments should configure their edge proxy or use a shared
  // limiter. We deliberately avoid blindly trusting spoofable client headers.
  return 'anonymous';
}

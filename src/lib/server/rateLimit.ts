// Per-IP fixed-window rate limiter, in-memory (Constitution V — no paid
// memstore). Single-instance v1 only; swap for a shared store if horizontally
// scaled. Self-prunes stale buckets to bound memory.

interface Bucket {
  count: number;
  windowStart: number;
}

const WINDOW_MS = 60_000;
const buckets = new Map<string, Bucket>();
let lastSweep = 0;

function sweep(now: number): void {
  if (now - lastSweep < WINDOW_MS) return;
  lastSweep = now;
  for (const [ip, b] of buckets) {
    if (now - b.windowStart > WINDOW_MS * 2) buckets.delete(ip);
  }
}

export interface RateResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(ip: string, limitPerMin: number): RateResult {
  const now = Date.now();
  sweep(now);

  let b = buckets.get(ip);
  if (!b || now - b.windowStart >= WINDOW_MS) {
    b = { count: 0, windowStart: now };
    buckets.set(ip, b);
  }

  if (b.count >= limitPerMin) {
    const retryAfterSec = Math.ceil((b.windowStart + WINDOW_MS - now) / 1000);
    return { allowed: false, remaining: 0, retryAfterSec: Math.max(1, retryAfterSec) };
  }

  b.count += 1;
  return { allowed: true, remaining: limitPerMin - b.count, retryAfterSec: 0 };
}

/** Best-effort client IP from proxy headers, falling back to a constant. */
export function clientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return headers.get("x-real-ip")?.trim() || "unknown";
}

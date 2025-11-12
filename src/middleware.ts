import { timingSafeEqual } from 'node:crypto';
import { createMiddleware } from 'hono/factory';

export const requestLog = createMiddleware<{ Variables: { requestId: string } }>(async (c, next) => {
  const started = performance.now();
  c.set('requestId', crypto.randomUUID());
  await next();
  const ms = (performance.now() - started).toFixed(1);
  c.header('X-Request-Id', c.get('requestId'));
  c.header('X-Response-Time', `${ms}ms`);
  console.log(`${c.req.method} ${c.req.path} ${c.res.status} ${ms}ms`);
});

export function requireKey(key: string) {
  const expected = Buffer.from(`Bearer ${key}`);
  return createMiddleware(async (c, next) => {
    const given = Buffer.from(c.req.header('authorization') ?? '');
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      return c.json({ error: 'unauthorized' }, 401);
    }
    await next();
  });
}

export function rateLimit(limit: number, windowMs: number) {
  let count = 0;
  let resetAt = 0;
  return createMiddleware(async (c, next) => {
    const now = Date.now();
    if (now >= resetAt) {
      count = 0;
      resetAt = now + windowMs;
    }
    count++;
    c.header('RateLimit-Remaining', String(Math.max(0, limit - count)));
    if (count > limit) {
      c.header('Retry-After', String(Math.ceil((resetAt - now) / 1000)));
      return c.json({ error: 'too many requests' }, 429);
    }
    await next();
  });
}

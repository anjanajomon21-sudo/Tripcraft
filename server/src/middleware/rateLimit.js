import { AppError } from './errorHandler.js';

export function createRateLimiter({ windowMs = 60_000, max = 40 } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.headers['x-forwarded-for'] || 'local';
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return next(
        new AppError(
          `Rate limit exceeded for route optimization. Please retry in ${retryAfterSec}s.`,
          429
        )
      );
    }

    record.count += 1;
    return next();
  };
}

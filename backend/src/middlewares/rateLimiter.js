const AppError = require('../utils/AppError');

/**
 * In-memory sliding window rate limiter middleware tanpa tambahan package eksternal.
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  maxRequests = 150,
  message = 'Terlalu banyak permintaan dari IP ini, silakan coba lagi nanti.',
} = {}) => {
  const hits = new Map();

  // Bersihkan entry yang sudah kedaluwarsa secara berkala
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of hits.entries()) {
      if (now > record.resetAt) {
        hits.delete(key);
      }
    }
  }, windowMs);

  if (cleanupTimer.unref) {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    let record = hits.get(ip);

    if (!record || now > record.resetAt) {
      record = { count: 1, resetAt: now + windowMs };
      hits.set(ip, record);
    } else {
      record.count += 1;
    }

    const remaining = Math.max(0, maxRequests - record.count);
    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', Math.ceil(record.resetAt / 1000));

    if (record.count > maxRequests) {
      return next(new AppError(message, 429));
    }

    return next();
  };
};

module.exports = {
  createRateLimiter,
};

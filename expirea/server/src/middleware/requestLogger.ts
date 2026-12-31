import type { RequestHandler } from 'express';

/**
 * Logs only method, base path (no query string, body, cookies, or personal data),
 * HTTP status code, and elapsed milliseconds.
 */
export const requestLogger: RequestHandler = (req, res, next) => {
  const start = Date.now();
  const safePath = req.originalUrl.split('?')[0] ?? '/';
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    if (process.env.NODE_ENV !== 'test') {
      console.log(`${req.method} ${safePath} ${res.statusCode} ${durationMs}ms`);
    }
  });
  next();
};

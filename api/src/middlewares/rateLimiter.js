/**
 * IP-based Rate Limiter Middleware
 * Implements a sliding window rate limiting algorithm
 * Limit: 50 requests per 60 seconds per unique IP
 */

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000; // 60 seconds
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 50;

// Store for request timestamps by IP
// Structure: { ip: [timestamp1, timestamp2, ...] }
const ipRequestMap = new Map();

function getClientIP(req) {
  return req.ip || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress || 
         req.connection.socket?.remoteAddress ||
         '0.0.0.0';
}

function cleanOldRequests(timestamps, now) {
  // Remove requests older than the window
  return timestamps.filter(timestamp => now - timestamp < WINDOW_MS);
}

function rateLimiter(req, res, next) {
  const clientIP = getClientIP(req);
  const now = Date.now();

  // Get or initialize request history for this IP
  let requests = ipRequestMap.get(clientIP) || [];

  // Clean old requests outside the window
  requests = cleanOldRequests(requests, now);

  // Check if limit exceeded
  if (requests.length >= MAX_REQUESTS) {
    const oldestRequest = requests[0];
    const retryAfterMs = WINDOW_MS - (now - oldestRequest);
    const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);

    return res.status(429).json({
      error: 'Too Many Requests',
      message: `Rate limit exceeded. Max ${MAX_REQUESTS} requests per ${WINDOW_MS / 1000} seconds allowed.`,
      retryAfter: retryAfterSeconds
    }).set('Retry-After', retryAfterSeconds.toString());
  }

  // Add current request timestamp
  requests.push(now);
  ipRequestMap.set(clientIP, requests);

  // Clean up old entries periodically to prevent memory leaks
  if (ipRequestMap.size > 10000) {
    const threshold = now - WINDOW_MS * 2;
    for (const [ip, timestamps] of ipRequestMap.entries()) {
      const filtered = timestamps.filter(t => t > threshold);
      if (filtered.length === 0) {
        ipRequestMap.delete(ip);
      } else {
        ipRequestMap.set(ip, filtered);
      }
    }
  }

  next();
}

module.exports = rateLimiter;

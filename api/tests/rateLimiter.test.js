const rateLimiter = require('../middlewares/rateLimiter');

describe('Rate Limiter Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      ip: '192.168.1.100',
      connection: { remoteAddress: '192.168.1.100' },
      socket: { remoteAddress: '192.168.1.100' }
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis()
    };
    next = jest.fn();
  });

  it('should allow requests within the rate limit', () => {
    for (let i = 0; i < 50; i++) {
      rateLimiter(req, res, next);
    }
    expect(next).toHaveBeenCalledTimes(50);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should reject the 51st request in a window', () => {
    for (let i = 0; i < 50; i++) {
      rateLimiter(req, res, next);
    }
    rateLimiter(req, res, next);
    
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalled();
    expect(res.set).toHaveBeenCalledWith('Retry-After', expect.any(String));
  });

  it('should return correct Retry-After value', () => {
    for (let i = 0; i < 50; i++) {
      rateLimiter(req, res, next);
    }
    rateLimiter(req, res, next);
    
    const retryAfterCall = res.set.mock.calls.find(call => call[0] === 'Retry-After');
    expect(retryAfterCall).toBeDefined();
    const retryAfterSeconds = parseInt(retryAfterCall[1]);
    expect(retryAfterSeconds).toBeGreaterThan(0);
    expect(retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  it('should differentiate between different IPs', () => {
    const req1 = { ...req, ip: '192.168.1.1' };
    const req2 = { ...req, ip: '192.168.1.2' };
    
    for (let i = 0; i < 50; i++) {
      rateLimiter(req1, res, next);
    }
    
    const next2 = jest.fn();
    const res2 = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis()
    };
    
    // Second IP should still be allowed
    rateLimiter(req2, res2, next2);
    expect(next2).toHaveBeenCalled();
    expect(res2.status).not.toHaveBeenCalled();
  });

  it('should include error message in response', () => {
    for (let i = 0; i < 50; i++) {
      rateLimiter(req, res, next);
    }
    rateLimiter(req, res, next);
    
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Too Many Requests'
      })
    );
  });
});

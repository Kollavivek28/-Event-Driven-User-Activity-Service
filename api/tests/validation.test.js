const { validateActivityPayload, isValidISO8601 } = require('../utils/validation');

describe('Validation Utility', () => {
  describe('isValidISO8601', () => {
    it('should validate correct ISO-8601 timestamps', () => {
      expect(isValidISO8601('2023-10-27T10:00:00Z')).toBe(true);
      expect(isValidISO8601('2023-10-27T10:00:00.000Z')).toBe(true);
      expect(isValidISO8601('2023-12-31T23:59:59.999Z')).toBe(true);
    });

    it('should reject invalid ISO-8601 timestamps', () => {
      expect(isValidISO8601('2023-10-27')).toBe(false);
      expect(isValidISO8601('10-27-2023')).toBe(false);
      expect(isValidISO8601('not-a-date')).toBe(false);
      expect(isValidISO8601('2023-13-01T10:00:00Z')).toBe(false);
      expect(isValidISO8601('2023-10-32T10:00:00Z')).toBe(false);
    });
  });

  describe('validateActivityPayload', () => {
    it('should validate correct payload', () => {
      const payload = {
        userId: 'user-123',
        eventType: 'user_login',
        timestamp: '2023-10-27T10:00:00Z',
        payload: { device: 'desktop' }
      };

      const result = validateActivityPayload(payload);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject null or non-object data', () => {
      expect(validateActivityPayload(null).valid).toBe(false);
      expect(validateActivityPayload(undefined).valid).toBe(false);
      expect(validateActivityPayload('string').valid).toBe(false);
      expect(validateActivityPayload(123).valid).toBe(false);
    });

    it('should validate userId', () => {
      const basePayload = {
        eventType: 'test',
        timestamp: '2023-10-27T10:00:00Z',
        payload: {}
      };

      expect(validateActivityPayload({ ...basePayload, userId: '' }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, userId: null }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, userId: 123 }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, userId: 'valid-user' }).valid).toBe(true);
    });

    it('should validate eventType', () => {
      const basePayload = {
        userId: 'user-123',
        timestamp: '2023-10-27T10:00:00Z',
        payload: {}
      };

      expect(validateActivityPayload({ ...basePayload, eventType: '' }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, eventType: null }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, eventType: 123 }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, eventType: 'valid_event' }).valid).toBe(true);
    });

    it('should validate timestamp', () => {
      const basePayload = {
        userId: 'user-123',
        eventType: 'test',
        payload: {}
      };

      expect(validateActivityPayload({ ...basePayload, timestamp: 'invalid' }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, timestamp: null }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, timestamp: 123 }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, timestamp: '2023-10-27T10:00:00Z' }).valid).toBe(true);
    });

    it('should validate payload is object', () => {
      const basePayload = {
        userId: 'user-123',
        eventType: 'test',
        timestamp: '2023-10-27T10:00:00Z'
      };

      expect(validateActivityPayload({ ...basePayload, payload: 'string' }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, payload: null }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, payload: 123 }).valid).toBe(false);
      expect(validateActivityPayload({ ...basePayload, payload: [] }).valid).toBe(true);
      expect(validateActivityPayload({ ...basePayload, payload: {} }).valid).toBe(true);
    });

    it('should return descriptive error messages', () => {
      const result1 = validateActivityPayload({ userId: '', eventType: 'test', timestamp: '2023-10-27T10:00:00Z', payload: {} });
      expect(result1.error).toContain('userId');

      const result2 = validateActivityPayload({ userId: 'user', eventType: '', timestamp: '2023-10-27T10:00:00Z', payload: {} });
      expect(result2.error).toContain('eventType');

      const result3 = validateActivityPayload({ userId: 'user', eventType: 'test', timestamp: 'invalid', payload: {} });
      expect(result3.error).toContain('ISO-8601');

      const result4 = validateActivityPayload({ userId: 'user', eventType: 'test', timestamp: '2023-10-27T10:00:00Z', payload: 'invalid' });
      expect(result4.error).toContain('payload');
    });
  });
});

const request = require('supertest');
const app = require('../server');
const { initializeRabbitMQ, publishActivity } = require('../utils/rabbitmqPublisher');
const { validateActivityPayload } = require('../utils/validation');

jest.mock('../utils/rabbitmqPublisher');
jest.mock('../utils/database');

describe('Activity Controller - POST /api/v1/activities', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    publishActivity.mockResolvedValue(true);
  });

  describe('Valid Request', () => {
    it('should accept valid activity payload and return 202', async () => {
      const validPayload = {
        userId: 'a1b2c3d4-e5f6-7890-1234-567890abcdef',
        eventType: 'user_login',
        timestamp: '2023-10-27T10:00:00Z',
        payload: {
          ipAddress: '192.168.1.1',
          device: 'desktop',
          browser: 'Chrome'
        }
      };

      const response = await request(app)
        .post('/api/v1/activities')
        .send(validPayload)
        .expect(202);

      expect(response.body.message).toBe('Event accepted for processing');
      expect(response.body.eventId).toBeDefined();
      expect(publishActivity).toHaveBeenCalled();
    });

    it('should include eventId in response', async () => {
      const validPayload = {
        userId: 'test-user-123',
        eventType: 'page_view',
        timestamp: '2023-10-27T10:00:00Z',
        payload: { page: '/home' }
      };

      const response = await request(app)
        .post('/api/v1/activities')
        .send(validPayload)
        .expect(202);

      expect(response.body.eventId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });
  });

  describe('Invalid Requests', () => {
    it('should return 400 for missing userId', async () => {
      const invalidPayload = {
        eventType: 'user_login',
        timestamp: '2023-10-27T10:00:00Z',
        payload: { device: 'desktop' }
      };

      const response = await request(app)
        .post('/api/v1/activities')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.error).toBeDefined();
      expect(publishActivity).not.toHaveBeenCalled();
    });

    it('should return 400 for empty userId', async () => {
      const invalidPayload = {
        userId: '',
        eventType: 'user_login',
        timestamp: '2023-10-27T10:00:00Z',
        payload: { device: 'desktop' }
      };

      const response = await request(app)
        .post('/api/v1/activities')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.error).toBe('userId must be a non-empty string');
    });

    it('should return 400 for missing eventType', async () => {
      const invalidPayload = {
        userId: 'user-123',
        timestamp: '2023-10-27T10:00:00Z',
        payload: { device: 'desktop' }
      };

      const response = await request(app)
        .post('/api/v1/activities')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.error).toBeDefined();
      expect(publishActivity).not.toHaveBeenCalled();
    });

    it('should return 400 for invalid timestamp format', async () => {
      const invalidPayload = {
        userId: 'user-123',
        eventType: 'user_login',
        timestamp: 'not-a-date',
        payload: { device: 'desktop' }
      };

      const response = await request(app)
        .post('/api/v1/activities')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.error).toContain('ISO-8601');
      expect(publishActivity).not.toHaveBeenCalled();
    });

    it('should return 400 for missing payload', async () => {
      const invalidPayload = {
        userId: 'user-123',
        eventType: 'user_login',
        timestamp: '2023-10-27T10:00:00Z'
      };

      const response = await request(app)
        .post('/api/v1/activities')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.error).toBeDefined();
      expect(publishActivity).not.toHaveBeenCalled();
    });

    it('should return 400 for non-object payload', async () => {
      const invalidPayload = {
        userId: 'user-123',
        eventType: 'user_login',
        timestamp: '2023-10-27T10:00:00Z',
        payload: 'not-an-object'
      };

      const response = await request(app)
        .post('/api/v1/activities')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.error).toBeDefined();
      expect(publishActivity).not.toHaveBeenCalled();
    });

    it('should return 400 for non-JSON body', async () => {
      const response = await request(app)
        .post('/api/v1/activities')
        .send('not-json')
        .expect(400);

      expect(response.body.error).toBeDefined();
    });
  });
});

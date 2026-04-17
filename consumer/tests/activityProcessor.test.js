const amqp = require('amqplib');
const { startConsumer } = require('../services/activityProcessor');
const { Activity } = require('../services/database');

jest.mock('amqplib');
jest.mock('../services/database');

describe('Activity Processor - Consumer', () => {
  let mockConnection;
  let mockChannel;
  let mockMessage;

  beforeEach(() => {
    jest.clearAllMocks();

    mockMessage = {
      content: Buffer.from(JSON.stringify({
        id: 'event-123',
        userId: 'user-123',
        eventType: 'user_login',
        timestamp: '2023-10-27T10:00:00Z',
        payload: { device: 'desktop' }
      }))
    };

    mockChannel = {
      prefetch: jest.fn().mockResolvedValue(undefined),
      assertQueue: jest.fn().mockResolvedValue(undefined),
      consume: jest.fn().mockResolvedValue(undefined),
      ack: jest.fn(),
      nack: jest.fn()
    };

    mockConnection = {
      createChannel: jest.fn().mockResolvedValue(mockChannel),
      close: jest.fn().mockResolvedValue(undefined)
    };

    amqp.connect = jest.fn().mockResolvedValue(mockConnection);
    Activity.findOne = jest.fn().mockResolvedValue(null);
    Activity.prototype.save = jest.fn().mockResolvedValue({});
  });

  describe('Consumer Initialization', () => {
    it('should connect to RabbitMQ', async () => {
      await startConsumer();

      expect(amqp.connect).toHaveBeenCalledWith(expect.stringContaining('amqp://'));
    });

    it('should create a channel', async () => {
      await startConsumer();

      expect(mockConnection.createChannel).toHaveBeenCalled();
    });

    it('should set prefetch to 1', async () => {
      await startConsumer();

      expect(mockChannel.prefetch).toHaveBeenCalledWith(1);
    });

    it('should assert the user_activities queue', async () => {
      await startConsumer();

      expect(mockChannel.assertQueue).toHaveBeenCalledWith('user_activities', { durable: true });
    });

    it('should start consuming messages', async () => {
      await startConsumer();

      expect(mockChannel.consume).toHaveBeenCalledWith('user_activities', expect.any(Function));
    });
  });

  describe('Message Processing', () => {
    it('should parse and process valid messages', async () => {
      let consumeCallback;
      mockChannel.consume.mockImplementation((queue, callback) => {
        consumeCallback = callback;
        return Promise.resolve();
      });

      Activity.mockImplementation(() => ({
        save: jest.fn().mockResolvedValue({})
      }));

      await startConsumer();
      await consumeCallback(mockMessage);

      expect(Activity.findOne).toHaveBeenCalledWith({ id: 'event-123' });
    });

    it('should save activity to database', async () => {
      let consumeCallback;
      mockChannel.consume.mockImplementation((queue, callback) => {
        consumeCallback = callback;
        return Promise.resolve();
      });

      const mockActivityInstance = {
        save: jest.fn().mockResolvedValue({})
      };
      Activity.mockImplementation(() => mockActivityInstance);

      await startConsumer();
      await consumeCallback(mockMessage);

      expect(mockActivityInstance.save).toHaveBeenCalled();
    });

    it('should acknowledge message after successful processing', async () => {
      let consumeCallback;
      mockChannel.consume.mockImplementation((queue, callback) => {
        consumeCallback = callback;
        return Promise.resolve();
      });

      Activity.mockImplementation(() => ({
        save: jest.fn().mockResolvedValue({})
      }));

      await startConsumer();
      await consumeCallback(mockMessage);

      expect(mockChannel.ack).toHaveBeenCalledWith(mockMessage);
    });

    it('should handle null messages', async () => {
      let consumeCallback;
      mockChannel.consume.mockImplementation((queue, callback) => {
        consumeCallback = callback;
        return Promise.resolve();
      });

      await startConsumer();
      const result = consumeCallback(null);

      expect(result).toBeUndefined();
      expect(mockChannel.ack).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should nack message on processing error', async () => {
      let consumeCallback;
      mockChannel.consume.mockImplementation((queue, callback) => {
        consumeCallback = callback;
        return Promise.resolve();
      });

      Activity.mockImplementation(() => {
        throw new Error('Database error');
      });

      await startConsumer();
      await consumeCallback(mockMessage);

      expect(mockChannel.nack).toHaveBeenCalledWith(mockMessage, false, true);
    });

    it('should nack and requeue on invalid JSON', async () => {
      let consumeCallback;
      mockChannel.consume.mockImplementation((queue, callback) => {
        consumeCallback = callback;
        return Promise.resolve();
      });

      const invalidMessage = {
        content: Buffer.from('not valid json')
      };

      await startConsumer();
      await consumeCallback(invalidMessage);

      expect(mockChannel.nack).toHaveBeenCalledWith(invalidMessage, false, true);
    });

    it('should nack on missing required fields', async () => {
      let consumeCallback;
      mockChannel.consume.mockImplementation((queue, callback) => {
        consumeCallback = callback;
        return Promise.resolve();
      });

      const incompleteMessage = {
        content: Buffer.from(JSON.stringify({
          id: 'event-123'
          // Missing userId and eventType
        }))
      };

      await startConsumer();
      await consumeCallback(incompleteMessage);

      expect(mockChannel.nack).toHaveBeenCalled();
    });

    it('should handle database connection errors', async () => {
      amqp.connect.mockRejectedValueOnce(new Error('Connection failed'));

      await expect(startConsumer()).rejects.toThrow('Connection failed');
    });
  });

  describe('Idempotency', () => {
    it('should skip processing duplicate events', async () => {
      let consumeCallback;
      mockChannel.consume.mockImplementation((queue, callback) => {
        consumeCallback = callback;
        return Promise.resolve();
      });

      // Existing activity
      Activity.findOne.mockResolvedValueOnce({ id: 'event-123' });

      const mockActivityInstance = {
        save: jest.fn()
      };
      Activity.mockImplementation(() => mockActivityInstance);

      await startConsumer();
      await consumeCallback(mockMessage);

      expect(mockActivityInstance.save).not.toHaveBeenCalled();
      expect(mockChannel.ack).toHaveBeenCalledWith(mockMessage);
    });
  });

  describe('Data Persistence', () => {
    it('should store all required fields', async () => {
      let consumeCallback;
      mockChannel.consume.mockImplementation((queue, callback) => {
        consumeCallback = callback;
        return Promise.resolve();
      });

      const mockActivityInstance = {
        save: jest.fn().mockResolvedValue({})
      };
      Activity.mockImplementation(function(data) {
        this.id = data.id;
        this.userId = data.userId;
        this.eventType = data.eventType;
        this.timestamp = data.timestamp;
        this.payload = data.payload;
        this.save = mockActivityInstance.save;
        return this;
      });

      await startConsumer();
      await consumeCallback(mockMessage);

      expect(Activity).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'event-123',
          userId: 'user-123',
          eventType: 'user_login',
          payload: { device: 'desktop' }
        })
      );
    });
  });
});

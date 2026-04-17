const { v4: uuidv4 } = require('uuid');
const { validateActivityPayload } = require('../utils/validation');
const { publishActivity } = require('../utils/rabbitmqPublisher');

async function ingestActivity(req, res) {
  try {
    // Validate input payload
    const validation = validateActivityPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    // Extract validated data
    const { userId, eventType, timestamp, payload } = req.body;

    // Create activity event with unique ID
    const activityEvent = {
      id: uuidv4(),
      userId,
      eventType,
      timestamp,
      payload,
      receivedAt: new Date().toISOString()
    };

    // Publish to RabbitMQ
    await publishActivity(activityEvent);

    // Return 202 Accepted
    res.status(202).json({
      message: 'Event accepted for processing',
      eventId: activityEvent.id
    });
  } catch (error) {
    console.error('Error ingesting activity:', error);
    res.status(500).json({ error: 'Failed to ingest activity' });
  }
}

module.exports = {
  ingestActivity
};

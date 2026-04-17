const amqp = require('amqplib');
const { Activity } = require('./database');

const QUEUE_NAME = 'user_activities';
let channel = null;
let connection = null;

async function startConsumer() {
  try {
    // Connect to RabbitMQ
    connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672');
    channel = await connection.createChannel();

    // Set prefetch count to process one message at a time
    await channel.prefetch(1);

    // Assert the queue
    await channel.assertQueue(QUEUE_NAME, { durable: true });
    console.log(`Consumer connected to queue: ${QUEUE_NAME}`);

    // Start consuming messages
    await channel.consume(QUEUE_NAME, async (message) => {
      if (message === null) {
        return;
      }

      try {
        // Parse the message content
        const content = message.content.toString();
        const activityEvent = JSON.parse(content);

        console.log(`Processing activity: ${activityEvent.id}`);

        // Process the activity
        await processActivity(activityEvent);

        // Acknowledge the message after successful processing
        channel.ack(message);
        console.log(`Acknowledged activity: ${activityEvent.id}`);
      } catch (error) {
        console.error('Error processing message:', error);

        // Nack the message and requeue it for retry
        channel.nack(message, false, true);
        console.log('Message nacked and requeued');
      }
    });
  } catch (error) {
    console.error('Error starting consumer:', error);
    throw error;
  }
}

async function processActivity(activityEvent) {
  try {
    // Validate the activity event
    if (!activityEvent.id || !activityEvent.userId || !activityEvent.eventType) {
      throw new Error('Invalid activity event: missing required fields');
    }

    // Check if activity already exists (idempotency)
    const existingActivity = await Activity.findOne({ id: activityEvent.id });
    if (existingActivity) {
      console.log(`Activity ${activityEvent.id} already processed, skipping`);
      return;
    }

    // Create new activity record
    const activity = new Activity({
      id: activityEvent.id,
      userId: activityEvent.userId,
      eventType: activityEvent.eventType,
      timestamp: new Date(activityEvent.timestamp),
      payload: activityEvent.payload,
      processedAt: new Date()
    });

    // Save to database
    await activity.save();
    console.log(`Activity saved to database: ${activityEvent.id}`);
  } catch (error) {
    console.error('Error processing activity:', error);
    throw error;
  }
}

async function closeConsumer() {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
    console.log('Consumer closed gracefully');
  } catch (error) {
    console.error('Error closing consumer:', error);
  }
}

module.exports = {
  startConsumer,
  closeConsumer
};

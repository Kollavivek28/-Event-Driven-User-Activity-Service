const amqp = require('amqplib');

const QUEUE_NAME = 'user_activities';
let channel = null;

async function initializeRabbitMQ() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672');
    
    // Handle connection close
    connection.on('close', () => {
      console.log('RabbitMQ connection closed');
      channel = null;
    });

    channel = await connection.createChannel();
    
    // Assert the queue
    await channel.assertQueue(QUEUE_NAME, { durable: true });
    console.log(`Queue '${QUEUE_NAME}' asserted`);
  } catch (error) {
    console.error('Failed to initialize RabbitMQ:', error);
    throw error;
  }
}

async function publishActivity(activityEvent) {
  if (!channel) {
    throw new Error('RabbitMQ channel not initialized');
  }

  try {
    const message = Buffer.from(JSON.stringify(activityEvent));
    const result = channel.sendToQueue(QUEUE_NAME, message, { persistent: true });
    
    if (!result) {
      throw new Error('Failed to send message to queue');
    }

    console.log(`Published activity event: ${activityEvent.id}`);
  } catch (error) {
    console.error('Error publishing activity:', error);
    throw error;
  }
}

module.exports = {
  initializeRabbitMQ,
  publishActivity
};

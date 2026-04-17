require('dotenv').config();
const { connectDatabase } = require('./services/database');
const { startConsumer } = require('./services/activityProcessor');

async function start() {
  try {
    console.log('Starting consumer service...');

    // Connect to database
    await connectDatabase();
    console.log('Connected to database');

    // Start consuming messages
    await startConsumer();
    console.log('Consumer started and listening for messages');
  } catch (error) {
    console.error('Failed to start consumer:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down consumer gracefully...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down consumer gracefully...');
  process.exit(0);
});

start();

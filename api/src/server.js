require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const activityRoutes = require('./routes/activityRoutes');
const { connectDatabase } = require('./utils/database');
const { initializeRabbitMQ } = require('./utils/rabbitmqPublisher');

const app = express();
const PORT = process.env.API_PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Routes
app.use('/api/v1', activityRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Initialize services and start server
async function start() {
  try {
    // Connect to database
    await connectDatabase();
    console.log('Connected to database');

    // Initialize RabbitMQ
    await initializeRabbitMQ();
    console.log('RabbitMQ initialized');

    // Start server
    app.listen(PORT, () => {
      console.log(`API Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

module.exports = app;

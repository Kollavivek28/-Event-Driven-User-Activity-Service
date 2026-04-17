const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  id: { type: String, unique: true, required: true },
  userId: { type: String, required: true, index: true },
  eventType: { type: String, required: true },
  timestamp: { type: Date, required: true },
  processedAt: { type: Date, default: Date.now },
  payload: { type: mongoose.Schema.Types.Mixed }
}, { timestamps: true });

const Activity = mongoose.model('Activity', activitySchema);

async function connectDatabase() {
  const databaseUrl = process.env.DATABASE_URL || 'mongodb://localhost:27017/activity_db';
  
  try {
    await mongoose.connect(databaseUrl, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('Consumer database connected successfully');
  } catch (error) {
    console.error('Consumer database connection error:', error);
    throw error;
  }
}

module.exports = {
  Activity,
  connectDatabase
};

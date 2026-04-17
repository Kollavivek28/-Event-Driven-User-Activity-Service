# Event Tracker - Microservice Activity Tracking System

A robust, scalable event-driven microservice for tracking user activities with asynchronous processing, rate limiting, and persistent storage.

## Overview

Event Tracker is a production-ready backend system that demonstrates best practices in modern microservice architecture. It consists of:

- **API Service**: REST API for ingesting user activity events with IP-based rate limiting
- **Consumer Service**: Asynchronous worker for processing and persisting events
- **RabbitMQ**: Message queue for decoupling API from processing
- **MongoDB**: Persistent storage for activity events

## Architecture

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       │ POST /api/v1/activities
       │
       ▼
┌─────────────────────────────────────────┐
│   API Service (Port 3000)               │
├─────────────────────────────────────────┤
│  ├─ Rate Limiter (50 req/min per IP)   │
│  ├─ Input Validation                   │
│  └─ RabbitMQ Publisher                 │
└─────────────┬───────────────────────────┘
              │
              │ JSON Message
              ▼
       ┌──────────────┐
       │  RabbitMQ    │
       │ Queue: user- │
       │ activities   │
       └──────┬───────┘
              │
              ▼
┌───────────────────────────────────────────┐
│   Consumer Service                        │
├───────────────────────────────────────────┤
│  ├─ Message Consumer                     │
│  ├─ Activity Processor                   │
│  ├─ Idempotency Check                    │
│  └─ Database Persistence                │
└────────────────┬────────────────────────┘
                 │
                 ▼
            ┌─────────────┐
            │  MongoDB    │
            │ activity_db │
            └─────────────┘
```

## Technology Stack

- **Node.js**: JavaScript runtime
- **Express.js**: REST API framework
- **RabbitMQ**: Message broker (AMQP protocol)
- **MongoDB**: NoSQL database with Mongoose ODM
- **Docker & Docker Compose**: Containerization and orchestration
- **Jest**: Unit testing framework
- **Supertest**: HTTP assertion library

## Core Features

✅ **Event-Driven Architecture**: Decoupled API and processing using message queues  
✅ **Rate Limiting**: IP-based sliding window rate limiting (50 req/min)  
✅ **Durable Message Queue**: Persistent RabbitMQ queue with acknowledgment  
✅ **Idempotency**: Duplicate event detection based on unique event ID  
✅ **Error Handling**: Comprehensive error handling with proper HTTP status codes  
✅ **Input Validation**: Strict validation for all activity payloads  
✅ **Health Checks**: Docker health checks with proper startup dependencies  
✅ **Unit Tests**: Comprehensive test coverage for critical logic  

## Project Structure

```
event-tracker/
├── api/
│   ├── src/
│   │   ├── controllers/
│   │   │   └── activityController.js      # Activity ingestion logic
│   │   ├── middlewares/
│   │   │   └── rateLimiter.js             # IP-based rate limiting
│   │   ├── routes/
│   │   │   └── activityRoutes.js          # API routes
│   │   ├── utils/
│   │   │   ├── database.js                # MongoDB connection & schema
│   │   │   ├── rabbitmqPublisher.js       # RabbitMQ initialization & publisher
│   │   │   └── validation.js              # Payload validation
│   │   └── server.js                      # Express server entry point
│   ├── tests/
│   │   ├── activityController.test.js     # API endpoint tests
│   │   ├── rateLimiter.test.js            # Rate limiter tests
│   │   └── validation.test.js             # Validation logic tests
│   ├── Dockerfile
│   ├── package.json
│   └── .dockerignore
├── consumer/
│   ├── src/
│   │   ├── services/
│   │   │   ├── activityProcessor.js       # Message processing & ACK logic
│   │   │   └── database.js                # MongoDB connection & schema
│   │   └── worker.js                      # Consumer entry point
│   ├── tests/
│   │   └── activityProcessor.test.js      # Consumer processing tests
│   ├── Dockerfile
│   ├── package.json
│   └── .dockerignore
├── docker-compose.yml                     # Multi-container orchestration
├── .env.example                           # Environment variables template
├── README.md                              # This file
└── API_DOCS.md                            # API documentation
```

## Prerequisites

- Docker & Docker Compose (v3.8+)
- Node.js 18+ (for local development)
- npm or yarn

## Installation & Setup

### Using Docker Compose (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd event-tracker
   ```

2. **Create `.env` file** from `.env.example`
   ```bash
   cp .env.example .env
   ```

3. **Start all services**
   ```bash
   docker-compose up --build
   ```

   This command will:
   - Build API and Consumer Docker images
   - Start RabbitMQ (with management UI at http://localhost:15672)
   - Start MongoDB (on port 27017)
   - Start API service (on port 3000)
   - Start Consumer service (background worker)

4. **Verify services are running**
   ```bash
   docker-compose ps
   ```

   All services should show `Up` status with health checks passing.

### Local Development (Optional)

1. **Install dependencies**
   ```bash
   # API service
   cd api
   npm install
   cd ..

   # Consumer service
   cd consumer
   npm install
   cd ..
   ```

2. **Start RabbitMQ and MongoDB** (via Docker)
   ```bash
   docker-compose up rabbitmq database
   ```

3. **Run API service locally**
   ```bash
   cd api
   npm run dev
   ```

4. **Run Consumer service locally** (in another terminal)
   ```bash
   cd consumer
   npm run dev
   ```

## Configuration

### Environment Variables

Create a `.env` file with the following variables:

```env
# API Configuration
API_PORT=3000
NODE_ENV=development

# Database Configuration
DATABASE_URL=mongodb://user:password@database:27017/activity_db?authSource=admin

# RabbitMQ Configuration
RABBITMQ_URL=amqp://guest:guest@rabbitmq:5672

# Rate Limiting Configuration
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=50
```

See `.env.example` for all available configuration options.

## API Usage

### Health Check Endpoint

```bash
curl http://localhost:3000/health
```

**Response (200 OK)**:
```json
{
  "status": "OK",
  "timestamp": "2023-10-27T10:00:00.000Z"
}
```

### Submit Activity Event

```bash
POST /api/v1/activities
Content-Type: application/json

{
  "userId": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
  "eventType": "user_login",
  "timestamp": "2023-10-27T10:00:00Z",
  "payload": {
    "ipAddress": "192.168.1.1",
    "device": "desktop",
    "browser": "Chrome"
  }
}
```

**Success Response (202 Accepted)**:
```json
{
  "message": "Event accepted for processing",
  "eventId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Rate Limit Exceeded (429 Too Many Requests)**:
```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Max 50 requests per 60 seconds allowed.",
  "retryAfter": 45
}
```
Header: `Retry-After: 45`

**Invalid Input (400 Bad Request)**:
```json
{
  "error": "userId must be a non-empty string"
}
```

## Testing

### Run All Tests

```bash
# API tests
docker-compose exec api npm test

# Consumer tests
docker-compose exec consumer npm test

# With coverage
docker-compose exec api npm test -- --coverage
docker-compose exec consumer npm test -- --coverage
```

### Run Specific Test Suite

```bash
# Test rate limiter
docker-compose exec api npm test -- rateLimiter.test.js

# Test validation
docker-compose exec api npm test -- validation.test.js

# Test consumer processor
docker-compose exec consumer npm test -- activityProcessor.test.js
```

### Test Coverage

Both services include comprehensive unit tests:

**API Service**:
- ✅ Activity endpoint validation (valid/invalid payloads)
- ✅ Rate limiter functionality
- ✅ Input validation logic
- ✅ RabbitMQ publisher error handling

**Consumer Service**:
- ✅ Message parsing and processing
- ✅ Database persistence
- ✅ Message acknowledgment
- ✅ Error handling and requeuing
- ✅ Idempotency checks

## Database Schema

### Activity Collection (MongoDB)

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  id: String (unique),              // Activity event UUID
  userId: String (indexed),         // User identifier
  eventType: String,                // Event type (e.g., user_login)
  timestamp: Date,                  // Event timestamp (ISO-8601)
  processedAt: Date,                // Processing timestamp
  payload: Object,                  // Flexible JSON payload
  createdAt: Date,                  // Automatic timestamp
  updatedAt: Date                   // Automatic timestamp
}
```

## RabbitMQ Management

Access RabbitMQ management UI: http://localhost:15672

- **Default Credentials**: guest / guest
- **Queue Name**: `user_activities`
- **Queue Settings**: Durable (persists messages across restarts)
- **Prefetch**: 1 (process one message at a time)

### Monitoring Queue

```bash
# Check queue status
docker-compose exec rabbitmq rabbitmq-queues list

# View queue details
docker-compose exec rabbitmq rabbitmqctl list_queues name messages consumers
```

## Troubleshooting

### Services Not Starting

```bash
# Check logs
docker-compose logs -f api
docker-compose logs -f consumer
docker-compose logs -f rabbitmq

# Restart services
docker-compose restart

# Full rebuild
docker-compose down -v
docker-compose up --build
```

### Rate Limit Issues

- **Too strict**: Reduce `RATE_LIMIT_MAX_REQUESTS` in `.env`
- **Not working**: Check middleware is applied to routes in `activityRoutes.js`
- **Memory leak**: Monitor with `docker stats`

### Database Connection Issues

```bash
# Check MongoDB is running
docker-compose ps database

# Verify connection string
docker-compose logs database

# Reset database
docker-compose down -v
docker-compose up database
```

### Message Not Processing

```bash
# Check consumer is running
docker-compose ps consumer

# View consumer logs
docker-compose logs -f consumer

# Check RabbitMQ queue
docker-compose exec rabbitmq rabbitmqctl list_queues
```

## Performance Considerations

- **Rate Limiter**: O(n) complexity where n = requests in window. Cleans old entries to prevent memory bloat.
- **Message Processing**: Single message at a time (prefetch: 1) to ensure reliability.
- **Idempotency**: Uses unique `id` field to detect duplicates efficiently.
- **Database Indexes**: `userId` indexed for faster queries.

## Security Recommendations

1. **Environment Variables**: Rotate credentials in `.env`
2. **RabbitMQ**: Change default credentials in production
3. **Database**: Use MongoDB authentication (configured in docker-compose.yml)
4. **HTTPS**: Add TLS termination proxy in production
5. **CORS**: Configure allowed origins in API
6. **Input Validation**: Sanitize payload data for large inputs

## Production Deployment

### Recommended Changes

1. **Use separate volumes** for data persistence
2. **Enable RabbitMQ clustering** for high availability
3. **Add Redis** for distributed rate limiting
4. **Implement API authentication** (API keys, JWT)
5. **Add logging aggregation** (ELK, DataDog)
6. **Use managed services** (MongoDB Atlas, CloudAMQP)
7. **Configure resource limits** in docker-compose.yml
8. **Add monitoring & alerting** (Prometheus, Grafana)

Example resource limits:
```yaml
services:
  api:
    deploy:
      resources:
        limits:
          cpus: '0.5'
          memory: 512M
        reservations:
          cpus: '0.25'
          memory: 256M
```

## Common Mistakes to Avoid

❌ **Forgot message acknowledgment**: Messages will be requeued constantly  
❌ **Hardcoded credentials**: Security vulnerability  
❌ **No input validation**: Malformed data in database  
❌ **Missing rate limit check**: Service vulnerable to abuse  
❌ **No idempotency**: Duplicate messages create duplicate records  
❌ **Synchronous processing**: API response blocked by database  
❌ **No health checks**: Services crash without notification  

## Contributing

1. Create feature branch: `git checkout -b feature/awesome-feature`
2. Write tests for new functionality
3. Ensure all tests pass: `npm test`
4. Commit changes: `git commit -am 'Add awesome feature'`
5. Push to branch: `git push origin feature/awesome-feature`
6. Submit pull request

## Monitoring & Debugging

### View Application Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api

# Follow logs with timestamps
docker-compose logs -f --timestamps api
```

### Database Queries

```bash
# Connect to MongoDB
docker-compose exec database mongosh -u user -p password

# List databases
show databases

# Use activity database
use activity_db

# View activities
db.activities.find().pretty()

# Count activities
db.activities.countDocuments()

# Get statistics
db.activities.stats()
```

### RabbitMQ Diagnostics

```bash
# Queue stats
docker-compose exec rabbitmq rabbitmqctl list_queues name messages consumers

# Channel stats
docker-compose exec rabbitmq rabbitmqctl list_channels

# Connection stats
docker-compose exec rabbitmq rabbitmqctl list_connections
```

## License

MIT

## Support

For issues or questions:
1. Check troubleshooting section
2. Review logs: `docker-compose logs -f`
3. Verify `.env` configuration
4. Run tests: `npm test`

---

**Built with ❤️ using Node.js, Express, RabbitMQ, and MongoDB**

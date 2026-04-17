function isValidISO8601(dateString) {
  const iso8601Regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
  if (!iso8601Regex.test(dateString)) {
    return false;
  }
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
}

function validateActivityPayload(data) {
  // Check if data exists
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Request body must be a valid JSON object' };
  }

  // Validate userId
  if (!data.userId || typeof data.userId !== 'string' || data.userId.trim() === '') {
    return { valid: false, error: 'userId must be a non-empty string' };
  }

  // Validate eventType
  if (!data.eventType || typeof data.eventType !== 'string' || data.eventType.trim() === '') {
    return { valid: false, error: 'eventType must be a non-empty string' };
  }

  // Validate timestamp
  if (!data.timestamp || typeof data.timestamp !== 'string') {
    return { valid: false, error: 'timestamp must be a valid ISO-8601 string' };
  }

  if (!isValidISO8601(data.timestamp)) {
    return { valid: false, error: 'timestamp must be a valid ISO-8601 string' };
  }

  // Validate payload
  if (!data.payload || typeof data.payload !== 'object') {
    return { valid: false, error: 'payload must be a valid JSON object' };
  }

  return { valid: true };
}

module.exports = {
  validateActivityPayload,
  isValidISO8601
};

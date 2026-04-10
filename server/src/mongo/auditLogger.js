const AuditLog = require('./AuditLog');
const { isMongoReady } = require('./connection');

async function logAuditEvent(event) {
  if (!isMongoReady()) {
    return;
  }

  try {
    await AuditLog.create(event);
  } catch (error) {
    console.warn('Audit log write failed:', error.message);
  }
}

async function fetchRecentAuditLogs(limit = 50) {
  if (!isMongoReady()) {
    return [];
  }

  try {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    return await AuditLog.find({})
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean();
  } catch (error) {
    console.warn('Audit log read failed:', error.message);
    return [];
  }
}

module.exports = { logAuditEvent, fetchRecentAuditLogs };

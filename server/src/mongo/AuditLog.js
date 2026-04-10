const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, index: true },
    actorId: { type: Number, default: null },
    actorRole: { type: String, default: null },
    entityType: { type: String, default: null, index: true },
    entityId: { type: Number, default: null, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'audit_logs',
  }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);

import { AuditLog } from '../models/AuditLog.js';

export async function recordAuditLog({ req, action, resourceType, resourceId = '', summary = '', metadata = null }) {
  try {
    await AuditLog.create({
      actor: req.user?._id || null,
      actorEmail: req.user?.email || '',
      action,
      resourceType,
      resourceId: resourceId?.toString() || '',
      summary,
      metadata,
      ip: req?.ip || '',
    });
  } catch {
    // audit logging should never break primary request flow
  }
}

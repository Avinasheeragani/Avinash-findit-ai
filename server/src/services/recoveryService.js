import { repos } from '../models/index.js';
import { emitGlobalEvent, emitToUser } from '../sockets/socketHandler.js';

export async function createOrUpdateRecovery({
  match,
  lostItem,
  foundItem,
  recoveryStatus = 'Match Detected',
  handoverLocation,
  notes = '',
}) {
  const existing = await repos.recoveries.findOne({ matchId: String(match._id) });
  if (existing) {
    const updated = await repos.recoveries.findByIdAndUpdate(existing._id, {
      recoveryStatus,
      handoverLocation: handoverLocation || existing.handoverLocation,
      notes: notes || existing.notes,
    });
    emitGlobalEvent('recovery:updated', updated);
    emitToUser(String(lostItem.ownerId), 'recovery:updated', updated);
    return updated;
  }

  const created = await repos.recoveries.create({
    matchId: String(match._id),
    lostItemId: String(lostItem._id),
    foundItemId: String(foundItem._id),
    ownerId: String(lostItem.ownerId),
    finderId: String(foundItem.finderId),
    recoveryStatus,
    handoverLocation: handoverLocation || foundItem.currentStorageLocation || 'Founders Admin Office Room 104',
    approvalStatus: 'pending',
    notes,
  });

  emitGlobalEvent('recovery:updated', created);
  emitToUser(String(lostItem.ownerId), 'recovery:updated', created);
  return created;
}

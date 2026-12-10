import { repos } from '../models/index.js';
import { createNotification } from '../services/notificationService.js';
import { createOrUpdateRecovery } from '../services/recoveryService.js';
import { emitGlobalEvent, emitToUser } from '../sockets/socketHandler.js';

export async function requestRecovery(req, res, next) {
  try {
    const match = await repos.matches.findById(req.params.matchId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found.' });
    }
    const lostItem = await repos.lostItems.findById(match.lostItemId);
    const foundItem = await repos.foundItems.findById(match.foundItemId);
    if (!lostItem || !foundItem) {
      return res.status(404).json({ error: 'Items for match not found.' });
    }

    const verification = await repos.verifications.findOne({ matchId: String(match._id) });
    const isParticipant =
      req.user.role === 'admin' ||
      String(lostItem.ownerId) === String(req.user.id) ||
      String(foundItem.finderId) === String(req.user.id) ||
      (verification && String(verification.ownerId) === String(req.user.id));

    if (!isParticipant) {
      return res.status(403).json({
        error: 'Start ownership verification or sign in as the item owner/finder to request recovery.',
      });
    }

    const recovery = await createOrUpdateRecovery({
      match,
      lostItem,
      foundItem,
      recoveryStatus: 'Ownership Verification',
      handoverLocation: req.body?.handoverLocation || foundItem.currentStorageLocation,
      notes: req.body?.notes || 'Recovery request initiated by claimant.',
    });

    return res.status(201).json({ recovery });
  } catch (err) {
    next(err);
  }
}

export async function getRecoveries(req, res, next) {
  try {
    const query =
      req.user.role === 'admin'
        ? {}
        : { $or: [{ ownerId: req.user.id }, { finderId: req.user.id }] };

    const recoveries = await repos.recoveries.find(query, { sort: { updatedAt: -1 } });
    return res.json({ recoveries });
  } catch (err) {
    next(err);
  }
}

export async function getRecoveryById(req, res, next) {
  try {
    const recovery = await repos.recoveries.findById(req.params.id);
    if (!recovery) {
      return res.status(404).json({ error: 'Recovery record not found.' });
    }
    if (
      req.user.role !== 'admin' &&
      String(recovery.ownerId) !== String(req.user.id) &&
      String(recovery.finderId) !== String(req.user.id)
    ) {
      return res.status(403).json({ error: 'Not authorized to view this recovery case.' });
    }
    return res.json({ recovery });
  } catch (err) {
    next(err);
  }
}

export async function updateRecoveryStatus(req, res, next) {
  try {
    const existing = await repos.recoveries.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Recovery record not found.' });
    }
    const { recoveryStatus, handoverLocation, approvalStatus, notes } = req.body;
    const patch = {};
    if (recoveryStatus) patch.recoveryStatus = recoveryStatus;
    if (handoverLocation) patch.handoverLocation = handoverLocation;
    if (approvalStatus) patch.approvalStatus = approvalStatus;
    if (typeof notes === 'string') patch.notes = notes;
    if (recoveryStatus === 'Item Returned') {
      patch.recoveryDate = new Date().toISOString();
    }

    const updated = await repos.recoveries.findByIdAndUpdate(req.params.id, patch);

    if (recoveryStatus === 'Item Returned' || recoveryStatus === 'Recovery Approved') {
      await repos.lostItems.findByIdAndUpdate(existing.lostItemId, { status: recoveryStatus });
      await repos.foundItems.findByIdAndUpdate(existing.foundItemId, { status: recoveryStatus });
    }

    emitGlobalEvent('recovery:updated', updated);
    emitToUser(String(existing.ownerId), 'recovery:updated', updated);

    return res.json({ recovery: updated });
  } catch (err) {
    next(err);
  }
}

export async function completeRecovery(req, res, next) {
  try {
    const existing = await repos.recoveries.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Recovery record not found.' });
    }

    const updated = await repos.recoveries.findByIdAndUpdate(req.params.id, {
      recoveryStatus: 'Item Returned',
      approvalStatus: 'approved',
      recoveryDate: new Date().toISOString(),
      notes: req.body?.notes || 'Physical handover signed off and completed.',
    });

    await repos.lostItems.findByIdAndUpdate(existing.lostItemId, { status: 'Item Returned' });
    await repos.foundItems.findByIdAndUpdate(existing.foundItemId, { status: 'Item Returned' });
    await repos.matches.findByIdAndUpdate(existing.matchId, { status: 'resolved' });

    await createNotification({
      userId: String(existing.ownerId),
      title: 'Item Successfully Returned',
      message: `Recovery completed at ${updated.handoverLocation}. Case closed.`,
      notificationType: 'item_returned',
      targetPage: 'recovery-tracking',
      relatedId: String(existing._id),
    });

    emitGlobalEvent('recovery:updated', updated);
    return res.json({ recovery: updated });
  } catch (err) {
    next(err);
  }
}

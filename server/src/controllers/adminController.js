import { repos } from '../models/index.js';
import { computeAnalyticsSnapshot } from './analyticsController.js';
import { createNotification } from '../services/notificationService.js';
import { createOrUpdateRecovery } from '../services/recoveryService.js';
import { sanitizeVerificationForClient } from '../services/verificationService.js';
import { emitGlobalEvent } from '../sockets/socketHandler.js';

export async function getAdminDashboard(_req, res, next) {
  try {
    const snap = await computeAnalyticsSnapshot();
    const recentActivities = await repos.agentActivities.find({}, { sort: { createdAt: -1 }, limit: 15 });
    return res.json({
      stats: snap.overview,
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminReports(_req, res, next) {
  try {
    const [lostItems, foundItems] = await Promise.all([
      repos.lostItems.find({}, { sort: { createdAt: -1 } }),
      repos.foundItems.find({}, { sort: { createdAt: -1 } }),
    ]);
    return res.json({ lostItems, foundItems });
  } catch (err) {
    next(err);
  }
}

export async function getAdminMatches(_req, res, next) {
  try {
    const matches = await repos.matches.find({}, { sort: { overallConfidenceScore: -1 } });
    return res.json({ matches });
  } catch (err) {
    next(err);
  }
}

export async function getAdminVerifications(_req, res, next) {
  try {
    const verifications = await repos.verifications.find({}, { sort: { updatedAt: -1 } });
    const lostItems = await repos.lostItems.find({});
    const foundItems = await repos.foundItems.find({});

    const enriched = verifications.map((ver) => {
      const lost = lostItems.find((l) => String(l._id) === String(ver.lostItemId));
      const found = foundItems.find((f) => String(f._id) === String(ver.foundItemId));
      return {
        ...sanitizeVerificationForClient(ver),
        protectedLostTraits: lost?.hiddenIdentifyingCharacteristics || '',
        protectedFoundNotes: found?.privateFinderNotes || '',
        storageLocation: found?.currentStorageLocation || '',
        lostItemName: lost?.itemName || '',
        foundItemName: found?.itemName || '',
      };
    });

    return res.json({ verifications: enriched });
  } catch (err) {
    next(err);
  }
}

export async function approveVerification(req, res, next) {
  try {
    const ver = await repos.verifications.findById(req.params.id);
    if (!ver) {
      return res.status(404).json({ error: 'Verification record not found.' });
    }

    const adminNotes = req.body?.adminNotes || 'Approved for handover with campus photo ID.';
    const updated = await repos.verifications.findByIdAndUpdate(ver._id, {
      adminReviewStatus: 'approved',
      adminNotes,
      reviewedBy: req.user.fullName,
    });

    const match = await repos.matches.findById(ver.matchId);
    const lostItem = await repos.lostItems.findById(ver.lostItemId);
    const foundItem = await repos.foundItems.findById(ver.foundItemId);

    if (match) await repos.matches.findByIdAndUpdate(match._id, { status: 'verified' });
    if (lostItem) await repos.lostItems.findByIdAndUpdate(lostItem._id, { status: 'Recovery Approved' });
    if (foundItem) await repos.foundItems.findByIdAndUpdate(foundItem._id, { status: 'Recovery Approved' });

    if (match && lostItem && foundItem) {
      await createOrUpdateRecovery({
        match,
        lostItem,
        foundItem,
        recoveryStatus: 'Recovery Approved',
        notes: adminNotes,
      });
      await repos.recoveries.updateMany(
        { matchId: String(match._id) },
        { approvalStatus: 'approved', recoveryStatus: 'Recovery Approved' }
      );
    }

    await createNotification({
      userId: String(ver.ownerId),
      title: 'Ownership Verified & Recovery Approved',
      message: `${req.user.fullName} approved your claim for ${lostItem?.itemName || 'your item'}. ${adminNotes}`,
      notificationType: 'recovery_approved',
      targetPage: 'recovery-tracking',
      relatedId: String(ver._id),
    });

    emitGlobalEvent('verification:completed', sanitizeVerificationForClient(updated));
    return res.json({ verification: sanitizeVerificationForClient(updated) });
  } catch (err) {
    next(err);
  }
}

export async function rejectVerification(req, res, next) {
  try {
    const ver = await repos.verifications.findById(req.params.id);
    if (!ver) {
      return res.status(404).json({ error: 'Verification record not found.' });
    }

    const adminNotes = req.body?.adminNotes || 'Submitted answers did not match protected item markers.';
    const updated = await repos.verifications.findByIdAndUpdate(ver._id, {
      adminReviewStatus: 'rejected',
      adminNotes,
      reviewedBy: req.user.fullName,
    });

    const match = await repos.matches.findById(ver.matchId);
    const lostItem = await repos.lostItems.findById(ver.lostItemId);
    const foundItem = await repos.foundItems.findById(ver.foundItemId);

    if (match) await repos.matches.findByIdAndUpdate(match._id, { status: 'rejected' });
    if (lostItem) await repos.lostItems.findByIdAndUpdate(lostItem._id, { status: 'Potential Match Found' });
    if (foundItem) await repos.foundItems.findByIdAndUpdate(foundItem._id, { status: 'Potential Match Found' });

    await createNotification({
      userId: String(ver.ownerId),
      title: 'Verification Declined by Administrator',
      message: adminNotes,
      notificationType: 'verification_required',
      targetPage: 'find-item',
      relatedId: String(ver.matchId),
    });

    emitGlobalEvent('verification:completed', sanitizeVerificationForClient(updated));
    return res.json({ verification: sanitizeVerificationForClient(updated) });
  } catch (err) {
    next(err);
  }
}

export async function getAdminUsers(_req, res, next) {
  try {
    const users = await repos.users.find({}, { sort: { createdAt: -1 } });
    return res.json({
      users: users.map(({ passwordHash, ...safe }) => safe),
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminAnalytics(_req, res, next) {
  try {
    const snap = await computeAnalyticsSnapshot();
    return res.json(snap);
  } catch (err) {
    next(err);
  }
}

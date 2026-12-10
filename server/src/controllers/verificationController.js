import { repos } from '../models/index.js';
import {
  buildExpectedHashes,
  evaluateSubmittedAnswers,
  generatePrivateQuestions,
  sanitizeVerificationForClient,
} from '../services/verificationService.js';
import { createNotification } from '../services/notificationService.js';
import { createOrUpdateRecovery } from '../services/recoveryService.js';
import { emitToAdmins, emitToUser } from '../sockets/socketHandler.js';

export async function startVerification(req, res, next) {
  try {
    const { matchId } = req.params;
    const match = await repos.matches.findById(matchId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found.' });
    }

    const lostItem = await repos.lostItems.findById(match.lostItemId);
    const foundItem = await repos.foundItems.findById(match.foundItemId);
    if (!lostItem || !foundItem) {
      return res.status(404).json({ error: 'Associated lost/found items not found.' });
    }

    let existing = await repos.verifications.findOne({ matchId: String(match._id) });
    if (!existing) {
      const { mode, questions } = await generatePrivateQuestions(lostItem);
      const { expectedAnswerHashes, expectedKeywords } = await buildExpectedHashes(lostItem);

      existing = await repos.verifications.create({
        matchId: String(match._id),
        lostItemId: String(lostItem._id),
        foundItemId: String(foundItem._id),
        ownerId: String(req.user.id),
        claimantName: req.user.fullName,
        privateQuestions: questions,
        expectedAnswerHashes,
        expectedKeywords,
        submittedAnswers: {},
        verificationAttempts: 0,
        maxAttempts: 3,
        verificationResult: { score: 0, recommendation: 'pending', notes: [], mode },
        adminReviewStatus: 'pending_answers',
      });

      emitToUser(req.user.id, 'verification:required', {
        matchId: String(match._id),
        verificationId: String(existing._id),
      });
    }

    return res.json({
      verification: sanitizeVerificationForClient(existing),
    });
  } catch (err) {
    next(err);
  }
}

export async function submitVerification(req, res, next) {
  try {
    const { matchId } = req.params;
    const { answers } = req.body;

    const verification = await repos.verifications.findOne({ matchId: String(matchId) });
    if (!verification) {
      return res.status(404).json({ error: 'Verification session not started for this match.' });
    }

    if (
      String(verification.ownerId) !== String(req.user.id) &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ error: 'Not authorized to submit answers for this verification.' });
    }

    const attempts = verification.verificationAttempts || 0;
    const maxAttempts = verification.maxAttempts || 3;
    if (attempts >= maxAttempts && verification.adminReviewStatus === 'rejected') {
      return res.status(429).json({
        error: 'Maximum verification attempts exceeded. Visit Founders Admin Office with photo ID.',
      });
    }

    const lostItem = await repos.lostItems.findById(verification.lostItemId);
    const foundItem = await repos.foundItems.findById(verification.foundItemId);
    const match = await repos.matches.findById(verification.matchId);

    const evaluation = await evaluateSubmittedAnswers({
      lostItem: lostItem || {},
      expectedAnswerHashes: verification.expectedAnswerHashes || [],
      expectedKeywords: verification.expectedKeywords || [],
      submittedAnswers: answers,
    });

    // Security policy: NEVER auto-approve ownership! Always require Administrator review.
    const updated = await repos.verifications.findByIdAndUpdate(verification._id, {
      submittedAnswers: answers,
      verificationAttempts: attempts + 1,
      verificationResult: evaluation,
      adminReviewStatus: 'pending_admin',
    });

    if (match) {
      await repos.matches.findByIdAndUpdate(match._id, { status: 'verification_in_progress' });
    }
    if (lostItem) {
      await repos.lostItems.findByIdAndUpdate(lostItem._id, { status: 'Administrator Review' });
    }
    if (foundItem) {
      await repos.foundItems.findByIdAndUpdate(foundItem._id, { status: 'Administrator Review' });
    }
    if (match && lostItem && foundItem) {
      await createOrUpdateRecovery({
        match,
        lostItem,
        foundItem,
        recoveryStatus: 'Administrator Review',
        notes: `Verification score ${evaluation.score}/100 awaiting administrator audit.`,
      });
    }

    await repos.agentActivities.create({
      agentName: 'Ownership Verification Agent',
      investigationId: `VER-${String(verification._id).slice(-6).toUpperCase()}`,
      task: `Evaluate claimant answers for ${lostItem?.itemName || 'item'}`,
      inputSummary: `${Object.keys(answers).length} submitted answer(s)`,
      outputSummary: `Alignment score ${evaluation.score}/100; escalated to Administrator Review.`,
      status: 'completed',
      mode: evaluation.mode,
      executionTimeMs: 120,
    });

    const admins = await repos.users.find({ role: 'admin' });
    for (const admin of admins) {
      await createNotification({
        userId: String(admin._id),
        title: `Verification Ready for Review (${evaluation.score}/100)`,
        message: `${req.user.fullName} submitted ownership answers for ${lostItem?.itemName || 'matched item'}.`,
        notificationType: 'verification_completed',
        targetPage: 'admin-panel',
        relatedId: String(verification._id),
      });
    }

    const safePayload = sanitizeVerificationForClient(updated);
    emitToUser(req.user.id, 'verification:completed', safePayload);
    emitToAdmins('verification:completed', safePayload);

    return res.json({ verification: safePayload });
  } catch (err) {
    next(err);
  }
}

export async function getVerificationStatus(req, res, next) {
  try {
    const verification = await repos.verifications.findOne({ matchId: String(req.params.matchId) });
    if (!verification) {
      return res.json({ verification: null });
    }
    const lostItem = await repos.lostItems.findById(verification.lostItemId);
    const foundItem = await repos.foundItems.findById(verification.foundItemId);
    const isAuthorized =
      req.user.role === 'admin' ||
      String(verification.ownerId) === String(req.user.id) ||
      (lostItem && String(lostItem.ownerId) === String(req.user.id)) ||
      (foundItem && String(foundItem.finderId) === String(req.user.id));

    if (!isAuthorized) {
      return res.status(403).json({ error: 'Not authorized to view this verification record.' });
    }
    return res.json({ verification: sanitizeVerificationForClient(verification) });
  } catch (err) {
    next(err);
  }
}

export async function getPendingVerifications(_req, res, next) {
  try {
    const pending = await repos.verifications.find(
      { adminReviewStatus: { $in: ['pending_answers', 'pending_admin'] } },
      { sort: { updatedAt: -1 } }
    );
    return res.json({
      verifications: pending.map(sanitizeVerificationForClient),
    });
  } catch (err) {
    next(err);
  }
}

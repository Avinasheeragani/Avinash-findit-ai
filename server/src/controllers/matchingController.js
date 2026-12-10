import { repos } from '../models/index.js';
import {
  DEFAULT_WEIGHTS,
  scoreItemPair,
  upsertMatchRecord,
} from '../services/matchingService.js';
import { sanitizeLostItem } from './lostItemController.js';
import { sanitizeFoundItem } from './foundItemController.js';

export async function runMatching(req, res, next) {
  try {
    const weights = req.body?.weights || DEFAULT_WEIGHTS;
    const minScore = Number(req.body?.minScore ?? 45);
    const lostItems = await repos.lostItems.find({ flagged: false });
    const foundItems = await repos.foundItems.find({ flagged: false });

    const generated = [];
    for (const lost of lostItems) {
      for (const found of foundItems) {
        const scored = scoreItemPair(lost, found, weights, 'DEMO');
        if (scored.overallConfidenceScore >= minScore) {
          const saved = await upsertMatchRecord(scored);
          generated.push(saved);
        }
      }
    }

    generated.sort((a, b) => b.overallConfidenceScore - a.overallConfidenceScore);

    return res.json({
      count: generated.length,
      weights,
      matches: generated,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMatches(req, res, next) {
  try {
    const matches = await repos.matches.find({}, { sort: { overallConfidenceScore: -1 } });
    const lostItems = await repos.lostItems.find({});
    const foundItems = await repos.foundItems.find({});

    const enriched = matches.map((m) => ({
      ...m,
      lostItem: sanitizeLostItem(
        lostItems.find((l) => String(l._id) === String(m.lostItemId)),
        req.user
      ),
      foundItem: sanitizeFoundItem(
        foundItems.find((f) => String(f._id) === String(m.foundItemId)),
        req.user
      ),
    }));

    return res.json({ matches: enriched });
  } catch (err) {
    next(err);
  }
}

export async function getMyMatches(req, res, next) {
  try {
    const myLost = await repos.lostItems.find({ ownerId: req.user.id });
    const myFound = await repos.foundItems.find({ finderId: req.user.id });
    const myLostIds = new Set(myLost.map((i) => String(i._id)));
    const myFoundIds = new Set(myFound.map((i) => String(i._id)));

    const allMatches = await repos.matches.find({}, { sort: { overallConfidenceScore: -1 } });
    const mine = allMatches.filter(
      (m) => myLostIds.has(String(m.lostItemId)) || myFoundIds.has(String(m.foundItemId))
    );

    return res.json({ matches: mine });
  } catch (err) {
    next(err);
  }
}

export async function getMatchById(req, res, next) {
  try {
    const match = await repos.matches.findById(req.params.id);
    if (!match) {
      return res.status(404).json({ error: 'Match record not found.' });
    }
    const lost = await repos.lostItems.findById(match.lostItemId);
    const found = await repos.foundItems.findById(match.foundItemId);
    return res.json({
      match,
      lostItem: sanitizeLostItem(lost, req.user),
      foundItem: sanitizeFoundItem(found, req.user),
    });
  } catch (err) {
    next(err);
  }
}

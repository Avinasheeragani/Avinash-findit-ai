import { repos } from '../models/index.js';
import { orchestrateInvestigation } from '../agents/agentOrchestrator.js';
import { emitGlobalEvent } from '../sockets/socketHandler.js';

export function sanitizeFoundItem(doc, viewerUser) {
  if (!doc) return null;
  const isFinderOrAdmin =
    viewerUser &&
    (viewerUser.role === 'admin' || String(viewerUser.id) === String(doc.finderId));

  if (isFinderOrAdmin) {
    return doc;
  }
  const { privateFinderNotes, finderId, ...publicSafe } = doc;
  return publicSafe;
}

export async function createFoundItem(req, res, next) {
  try {
    const body = req.body;
    const uploadedImageUrl = req.file ? `/uploads/${req.file.filename}` : body.imageUrl || '';

    const item = await repos.foundItems.create({
      itemName: body.itemName,
      category: body.category,
      description: body.description,
      imageUrl: uploadedImageUrl,
      colour: body.colour,
      brand: body.brand || '',
      dateFound: body.dateFound,
      approximateTime: body.approximateTime || '12:00',
      location: body.location,
      latitude: Number(body.latitude ?? 37.4275),
      longitude: Number(body.longitude ?? -122.1697),
      currentStorageLocation: body.currentStorageLocation,
      privateFinderNotes: body.privateFinderNotes || '',
      finderId: req.user.id,
      finderName: req.user.fullName,
      flagged: false,
      status: 'Report Submitted',
    });

    emitGlobalEvent('found:item:created', sanitizeFoundItem(item, null));

    const investigation = await orchestrateInvestigation({
      subjectItem: item,
      reportType: 'found',
      imageBase64: body.imageBase64,
      mimeType: body.mimeType,
    });

    const refreshed = await repos.foundItems.findById(item._id);
    return res.status(201).json({
      item: sanitizeFoundItem(refreshed || item, req.user),
      investigation,
    });
  } catch (err) {
    next(err);
  }
}

export async function getFoundItems(req, res, next) {
  try {
    const query = { flagged: false };
    if (typeof req.query.category === 'string' && req.query.category !== 'All') {
      query.category = req.query.category;
    }
    const items = await repos.foundItems.find(query, { sort: { createdAt: -1 } });
    return res.json({
      items: items.map((doc) => sanitizeFoundItem(doc, req.user)),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyFoundItems(req, res, next) {
  try {
    const items = await repos.foundItems.find(
      { finderId: req.user.id },
      { sort: { createdAt: -1 } }
    );
    return res.json({
      items: items.map((doc) => sanitizeFoundItem(doc, req.user)),
    });
  } catch (err) {
    next(err);
  }
}

export async function getFoundItemById(req, res, next) {
  try {
    const item = await repos.foundItems.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Found item report not found.' });
    }
    return res.json({ item: sanitizeFoundItem(item, req.user) });
  } catch (err) {
    next(err);
  }
}

export async function updateFoundItem(req, res, next) {
  try {
    const existing = await repos.foundItems.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Found item report not found.' });
    }
    if (String(existing.finderId) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to modify this found item report.' });
    }

    const allowedFields = [
      'itemName',
      'category',
      'description',
      'colour',
      'brand',
      'dateFound',
      'approximateTime',
      'location',
      'latitude',
      'longitude',
      'currentStorageLocation',
      'privateFinderNotes',
    ];
    const patch = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) patch[key] = req.body[key];
    }
    if (req.user.role === 'admin') {
      if (req.body.status !== undefined) patch.status = req.body.status;
      if (req.body.flagged !== undefined) patch.flagged = Boolean(req.body.flagged);
    }

    const updated = await repos.foundItems.findByIdAndUpdate(req.params.id, patch);
    return res.json({ item: sanitizeFoundItem(updated, req.user) });
  } catch (err) {
    next(err);
  }
}

export async function deleteFoundItem(req, res, next) {
  try {
    const existing = await repos.foundItems.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Found item report not found.' });
    }
    if (String(existing.finderId) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this found item report.' });
    }
    await repos.foundItems.findByIdAndDelete(req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}

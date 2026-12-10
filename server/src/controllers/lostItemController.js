import { repos } from '../models/index.js';
import { orchestrateInvestigation } from '../agents/agentOrchestrator.js';
import { emitGlobalEvent } from '../sockets/socketHandler.js';

export function sanitizeLostItem(doc, viewerUser) {
  if (!doc) return null;
  const isOwnerOrAdmin =
    viewerUser &&
    (viewerUser.role === 'admin' || String(viewerUser.id) === String(doc.ownerId));

  if (isOwnerOrAdmin) {
    return doc;
  }
  const { hiddenIdentifyingCharacteristics, contactInfo, ...publicSafe } = doc;
  return publicSafe;
}

export async function createLostItem(req, res, next) {
  try {
    const body = req.body;
    const uploadedImageUrl = req.file ? `/uploads/${req.file.filename}` : body.imageUrl || '';

    const item = await repos.lostItems.create({
      itemName: body.itemName,
      category: body.category,
      description: body.description,
      imageUrl: uploadedImageUrl,
      colour: body.colour,
      brand: body.brand || '',
      dateLost: body.dateLost,
      approximateTime: body.approximateTime || '12:00',
      location: body.location,
      latitude: Number(body.latitude ?? 37.4275),
      longitude: Number(body.longitude ?? -122.1697),
      hiddenIdentifyingCharacteristics: body.hiddenIdentifyingCharacteristics,
      contactInfo: body.contactInfo || req.user.email,
      ownerId: req.user.id,
      ownerName: req.user.fullName,
      flagged: false,
      status: 'Report Submitted',
    });

    emitGlobalEvent('lost:item:created', sanitizeLostItem(item, null));

    const investigation = await orchestrateInvestigation({
      subjectItem: item,
      reportType: 'lost',
      imageBase64: body.imageBase64,
      mimeType: body.mimeType,
    });

    const refreshed = await repos.lostItems.findById(item._id);
    return res.status(201).json({
      item: sanitizeLostItem(refreshed || item, req.user),
      investigation,
    });
  } catch (err) {
    next(err);
  }
}

export async function getLostItems(req, res, next) {
  try {
    const query = { flagged: false };
    if (typeof req.query.category === 'string' && req.query.category !== 'All') {
      query.category = req.query.category;
    }
    const items = await repos.lostItems.find(query, { sort: { createdAt: -1 } });
    return res.json({
      items: items.map((doc) => sanitizeLostItem(doc, req.user)),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyLostItems(req, res, next) {
  try {
    const items = await repos.lostItems.find(
      { ownerId: req.user.id },
      { sort: { createdAt: -1 } }
    );
    return res.json({
      items: items.map((doc) => sanitizeLostItem(doc, req.user)),
    });
  } catch (err) {
    next(err);
  }
}

export async function getLostItemById(req, res, next) {
  try {
    const item = await repos.lostItems.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Lost item report not found.' });
    }
    return res.json({ item: sanitizeLostItem(item, req.user) });
  } catch (err) {
    next(err);
  }
}

export async function updateLostItem(req, res, next) {
  try {
    const existing = await repos.lostItems.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Lost item report not found.' });
    }
    if (String(existing.ownerId) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to modify this lost item report.' });
    }

    const allowedFields = [
      'itemName',
      'category',
      'description',
      'colour',
      'brand',
      'dateLost',
      'approximateTime',
      'location',
      'latitude',
      'longitude',
      'hiddenIdentifyingCharacteristics',
      'contactInfo',
    ];
    const patch = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) patch[key] = req.body[key];
    }
    if (req.user.role === 'admin') {
      if (req.body.status !== undefined) patch.status = req.body.status;
      if (req.body.flagged !== undefined) patch.flagged = Boolean(req.body.flagged);
    }

    const updated = await repos.lostItems.findByIdAndUpdate(req.params.id, patch);
    return res.json({ item: sanitizeLostItem(updated, req.user) });
  } catch (err) {
    next(err);
  }
}

export async function deleteLostItem(req, res, next) {
  try {
    const existing = await repos.lostItems.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Lost item report not found.' });
    }
    if (String(existing.ownerId) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this lost item report.' });
    }
    await repos.lostItems.findByIdAndDelete(req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}

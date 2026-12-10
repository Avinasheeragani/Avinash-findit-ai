import { repos } from '../models/index.js';

export async function getNotifications(req, res, next) {
  try {
    const query = req.user.role === 'admin' && req.query.scope === 'all'
      ? {}
      : { userId: req.user.id };

    const notifications = await repos.notifications.find(query, { sort: { createdAt: -1 } });
    return res.json({ notifications });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notif = await repos.notifications.findById(req.params.id);
    if (!notif) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    if (String(notif.userId) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to update this notification.' });
    }
    const updated = await repos.notifications.findByIdAndUpdate(req.params.id, { readStatus: true });
    return res.json({ notification: updated });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await repos.notifications.updateMany({ userId: req.user.id }, { readStatus: true });
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

import { repos } from '../models/index.js';
import { emitToAdmins, emitToUser } from '../sockets/socketHandler.js';

export async function createNotification({
  userId,
  title,
  message,
  notificationType,
  targetPage = 'notifications',
  relatedId = '',
  notifyAdmins = false,
}) {
  const notification = await repos.notifications.create({
    userId: String(userId),
    title,
    message,
    notificationType,
    readStatus: false,
    targetPage,
    relatedId: String(relatedId || ''),
  });

  emitToUser(String(userId), 'notification:new', notification);
  if (notifyAdmins) {
    emitToAdmins('notification:new', notification);
  }

  return notification;
}

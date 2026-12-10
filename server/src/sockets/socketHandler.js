import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/environment.js';
import { logger } from '../utils/logger.js';

let ioInstance = null;

export function initSocketIO(httpServer, allowedOrigins) {
  ioInstance = new SocketIOServer(httpServer, {
    destroyUpgrade: false,
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
    },
  });

  ioInstance.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Socket authentication required'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      socket.user = {
        id: String(decoded.sub),
        role: decoded.role,
        email: decoded.email,
        fullName: decoded.fullName,
      };
      next();
    } catch {
      next(new Error('Invalid socket authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const user = socket.user;
    if (user?.id) {
      socket.join(`user:${user.id}`);
      if (user.role === 'admin') {
        socket.join('role:admin');
      }
      logger.info('Socket client connected', { userId: user.id, role: user.role });
    }

    socket.on('disconnect', () => {
      if (user?.id) {
        logger.info('Socket client disconnected', { userId: user.id });
      }
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitGlobalEvent(eventName, payload) {
  if (!ioInstance) return;
  ioInstance.emit(eventName, payload);
}

export function emitToUser(userId, eventName, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(eventName, payload);
}

export function emitToAdmins(eventName, payload) {
  if (!ioInstance) return;
  ioInstance.to('role:admin').emit(eventName, payload);
}

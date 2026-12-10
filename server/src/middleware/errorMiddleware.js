import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res, _next) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  logger.error('Unhandled API error', err);

  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: 'Uploaded image exceeds maximum allowed file size (5MB).',
    });
  }

  if (err?.name === 'MulterError') {
    return res.status(400).json({ error: err.message });
  }

  const statusCode = err?.statusCode || 500;
  res.status(statusCode).json({
    error: err?.message || 'Internal server error',
  });
}

export const logger = {
  info: (message, meta = {}) => {
    console.log(`[FindIt AI] ${new Date().toISOString()} INFO: ${message}`, Object.keys(meta).length ? JSON.stringify(meta) : '');
  },
  warn: (message, meta = {}) => {
    console.warn(`[FindIt AI] ${new Date().toISOString()} WARN: ${message}`, Object.keys(meta).length ? JSON.stringify(meta) : '');
  },
  error: (message, error) => {
    console.error(`[FindIt AI] ${new Date().toISOString()} ERROR: ${message}`, error?.message || error || '');
  },
};

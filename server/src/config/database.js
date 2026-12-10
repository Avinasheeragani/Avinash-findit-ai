import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { env } from './environment.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, '../../data/findit_store.json');

let mongoConnected = false;

const emptyCollections = {
  users: [],
  lostItems: [],
  foundItems: [],
  matches: [],
  verifications: [],
  notifications: [],
  recoveries: [],
  agentActivities: [],
};

let memoryStore = { ...emptyCollections };

function loadDiskStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      memoryStore = { ...emptyCollections, ...parsed };
    }
  } catch (err) {
    logger.warn('Could not load disk fallback store; initializing fresh store', { err: err.message });
  }
}

function persistDiskStore() {
  try {
    fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf8');
  } catch (err) {
    logger.warn('Could not persist fallback store to disk', { err: err.message });
  }
}

export async function connectDatabase() {
  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 2000,
      connectTimeoutMS: 2000,
    });
    mongoConnected = true;
    logger.info('Connected to MongoDB', { uri: env.mongodbUri.replace(/\/\/.*@/, '//***@') });
  } catch (err) {
    mongoConnected = false;
    loadDiskStore();
    logger.warn('MongoDB not reachable in current environment; using server-side persistent JSON fallback store', {
      reason: err.message,
    });
  }
  return mongoConnected;
}

export function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}

function matchesQuery(doc, query = {}) {
  for (const [key, val] of Object.entries(query)) {
    if (key === '$or' && Array.isArray(val)) {
      if (!val.some((sub) => matchesQuery(doc, sub))) return false;
      continue;
    }
    if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
      if ('$in' in val && Array.isArray(val.$in)) {
        if (!val.$in.map(String).includes(String(doc[key]))) return false;
        continue;
      }
      if ('$ne' in val) {
        if (String(doc[key]) === String(val.$ne)) return false;
        continue;
      }
    }
    if (String(doc[key] ?? '') !== String(val ?? '')) {
      return false;
    }
  }
  return true;
}

export function createRepo(Model, collectionKey) {
  return {
    async find(query = {}, options = {}) {
      if (isMongoConnected()) {
        let q = Model.find(query);
        if (options.sort) q = q.sort(options.sort);
        if (options.limit) q = q.limit(options.limit);
        return q.lean();
      }
      let rows = [...(memoryStore[collectionKey] || [])].filter((d) => matchesQuery(d, query));
      if (options.sort) {
        const [[field, dir]] = Object.entries(options.sort);
        rows.sort((a, b) => {
          const av = a[field] || '';
          const bv = b[field] || '';
          return dir === -1 ? (bv > av ? 1 : -1) : av > bv ? 1 : -1;
        });
      }
      if (options.limit) rows = rows.slice(0, options.limit);
      return rows;
    },

    async findOne(query = {}) {
      if (isMongoConnected()) {
        return Model.findOne(query).lean();
      }
      const rows = memoryStore[collectionKey] || [];
      return rows.find((d) => matchesQuery(d, query)) || null;
    },

    async findById(id) {
      if (!id) return null;
      if (isMongoConnected()) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return Model.findById(id).lean();
      }
      return (memoryStore[collectionKey] || []).find((d) => String(d._id) === String(id)) || null;
    },

    async create(data) {
      if (isMongoConnected()) {
        const doc = await Model.create(data);
        return doc.toObject();
      }
      const now = new Date().toISOString();
      const doc = {
        _id: data._id || crypto.randomBytes(12).toString('hex'),
        ...data,
        createdAt: data.createdAt || now,
        updatedAt: now,
      };
      memoryStore[collectionKey] = [doc, ...(memoryStore[collectionKey] || [])];
      persistDiskStore();
      return doc;
    },

    async findByIdAndUpdate(id, update) {
      if (isMongoConnected()) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        const payload = update.$set ? update : { $set: update };
        return Model.findByIdAndUpdate(id, payload, { new: true, runValidators: true }).lean();
      }
      const rows = memoryStore[collectionKey] || [];
      const idx = rows.findIndex((d) => String(d._id) === String(id));
      if (idx === -1) return null;
      const patch = update.$set ? update.$set : update;
      const updated = {
        ...rows[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      rows[idx] = updated;
      persistDiskStore();
      return updated;
    },

    async updateMany(query, update) {
      if (isMongoConnected()) {
        const payload = update.$set ? update : { $set: update };
        return Model.updateMany(query, payload);
      }
      const patch = update.$set ? update.$set : update;
      let modifiedCount = 0;
      memoryStore[collectionKey] = (memoryStore[collectionKey] || []).map((d) => {
        if (matchesQuery(d, query)) {
          modifiedCount += 1;
          return { ...d, ...patch, updatedAt: new Date().toISOString() };
        }
        return d;
      });
      persistDiskStore();
      return { modifiedCount };
    },

    async findByIdAndDelete(id) {
      if (isMongoConnected()) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return Model.findByIdAndDelete(id).lean();
      }
      const rows = memoryStore[collectionKey] || [];
      const target = rows.find((d) => String(d._id) === String(id)) || null;
      memoryStore[collectionKey] = rows.filter((d) => String(d._id) !== String(id));
      persistDiskStore();
      return target;
    },

    async countDocuments(query = {}) {
      if (isMongoConnected()) {
        return Model.countDocuments(query);
      }
      return (memoryStore[collectionKey] || []).filter((d) => matchesQuery(d, query)).length;
    },

    async clearAll() {
      if (isMongoConnected()) {
        return Model.deleteMany({});
      }
      memoryStore[collectionKey] = [];
      persistDiskStore();
    },
  };
}

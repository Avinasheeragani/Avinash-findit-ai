import { createRepo } from '../config/database.js';
import { User } from './User.js';
import { LostItem } from './LostItem.js';
import { FoundItem } from './FoundItem.js';
import { Match } from './Match.js';
import { Verification } from './Verification.js';
import { Notification } from './Notification.js';
import { Recovery } from './Recovery.js';
import { AgentActivity } from './AgentActivity.js';

export const repos = {
  users: createRepo(User, 'users'),
  lostItems: createRepo(LostItem, 'lostItems'),
  foundItems: createRepo(FoundItem, 'foundItems'),
  matches: createRepo(Match, 'matches'),
  verifications: createRepo(Verification, 'verifications'),
  notifications: createRepo(Notification, 'notifications'),
  recoveries: createRepo(Recovery, 'recoveries'),
  agentActivities: createRepo(AgentActivity, 'agentActivities'),
};

export {
  User,
  LostItem,
  FoundItem,
  Match,
  Verification,
  Notification,
  Recovery,
  AgentActivity,
};

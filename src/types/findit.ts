export type UserRole = 'student' | 'finder' | 'admin';

export type ItemCategory =
  | 'Electronics'
  | 'Wallets'
  | 'Identity Cards'
  | 'Books'
  | 'Bags'
  | 'Keys'
  | 'Clothing'
  | 'Accessories'
  | 'Other';

export type NavPage =
  | 'home'
  | 'dashboard'
  | 'report-lost'
  | 'report-found'
  | 'find-item'
  | 'ai-detective'
  | 'campus-map'
  | 'notifications'
  | 'recovery-tracking'
  | 'analytics'
  | 'admin-panel'
  | 'settings';

export type RecoveryStage =
  | 'Report Submitted'
  | 'AI Analysis'
  | 'Potential Match Found'
  | 'Ownership Verification'
  | 'Administrator Review'
  | 'Recovery Approved'
  | 'Item Returned';

export type AgentId =
  | 'image-detective'
  | 'description-analyst'
  | 'location-tracker'
  | 'matching-detective'
  | 'verification-agent'
  | 'recovery-coordinator';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  campusId: string;
  department: string;
  createdAt: string;
}

export interface CampusLocation {
  id: string;
  name: string;
  shortName: string;
  buildingType: 'Library' | 'Cafeteria' | 'Laboratory' | 'Parking' | 'Administration' | 'Academic' | 'Student Union';
  lat: number;
  lng: number;
  deskInfo: string;
}

export interface ImageAnalysisResult {
  mode: 'LIVE AI' | 'DEMO';
  category: string;
  primaryColors: string[];
  shapeAndAppearance: string;
  brandOrModel: string;
  identifyingCharacteristics: string[];
  featureSummary: string;
  keywords: string[];
  confidenceNote: string;
}

export interface DescriptionAnalysisResult {
  mode: 'LIVE AI' | 'DEMO';
  keywords: string[];
  extractedTraits: string[];
  conflicts: string[];
  summary: string;
}

export interface LostFoundItem {
  id: string;
  reportType: 'lost' | 'found';
  title: string;
  category: ItemCategory;
  description: string;
  imageUrl?: string;
  imageAnalysis?: ImageAnalysisResult;
  descriptionAnalysis?: DescriptionAnalysisResult;
  date: string;
  time: string;
  locationId: string;
  locationName: string;
  storageLocation?: string;
  color: string;
  brandModel: string;
  hiddenCharacteristics?: string;
  contactInfo?: string;
  reporterId: string;
  reporterName: string;
  status: RecoveryStage;
  flagged?: boolean;
  flagReason?: string;
  createdAt: string;
}

export interface MatchWeights {
  image: number;
  description: number;
  category: number;
  color: number;
  location: number;
  datetime: number;
  brand: number;
}

export interface MatchBreakdown {
  image: number;
  description: number;
  category: number;
  color: number;
  location: number;
  datetime: number;
  brand: number;
}

export interface MatchResult {
  id: string;
  lostItemId: string;
  foundItemId: string;
  confidenceScore: number;
  breakdown: MatchBreakdown;
  matchingTraits: string[];
  differences: string[];
  explanation: string;
  distanceMeters: number;
  createdAt: string;
}

export interface VerificationQuestion {
  id: string;
  question: string;
  hint: string;
}

export interface VerificationSubmission {
  id: string;
  matchId: string;
  lostItemId: string;
  foundItemId: string;
  claimantId: string;
  claimantName: string;
  questions: VerificationQuestion[];
  answers: Record<string, string>;
  evaluationScore: number;
  aiRecommendation: 'recommend_admin_review' | 'needs_clarification' | 'insufficient_match';
  evaluationNotes: string[];
  attemptCount: number;
  status: 'pending_answers' | 'pending_admin' | 'approved' | 'rejected';
  adminNotes?: string;
  reviewedBy?: string;
  protectedLostTraits?: string;
  protectedFoundNotes?: string;
  storageLocation?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgentState {
  id: AgentId;
  name: string;
  roleTitle: string;
  status: 'idle' | 'processing' | 'completed';
  currentTask: string;
  latestActivity: string;
  completedTasks: number;
  mode: 'LIVE AI' | 'DEMO';
}

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  agentId: AgentId;
  agentName: string;
  message: string;
  mode: 'LIVE AI' | 'DEMO';
  caseRef?: string;
}

export interface AppNotification {
  id: string;
  type:
    | 'match_found'
    | 'similar_item'
    | 'verification_required'
    | 'verification_completed'
    | 'recovery_approved'
    | 'item_returned';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  targetPage: NavPage;
  relatedId?: string;
}

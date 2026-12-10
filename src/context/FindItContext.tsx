import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  CAMPUS_LOCATIONS,
  DEMO_USERS,
  INITIAL_AGENTS,
  INITIAL_AGENT_LOGS,
  INITIAL_ITEMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_VERIFICATIONS,
} from '../data/demoData';
import type {
  AgentId,
  AgentLogEntry,
  AgentState,
  AppNotification,
  CampusLocation,
  LostFoundItem,
  MatchResult,
  MatchWeights,
  NavPage,
  RecoveryStage,
  UserAccount,
  UserRole,
  VerificationSubmission,
} from '../types/findit';
import { DEFAULT_MATCH_WEIGHTS, generateAllMatches } from '../utils/matchingEngine';
import { apiRequest, getSocketOrigin } from '../utils/apiClient';

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface ReportPayload
  extends Omit<
    LostFoundItem,
    'id' | 'reportType' | 'reporterId' | 'reporterName' | 'status' | 'createdAt'
  > {
  imageFile?: File;
}

interface FindItContextValue {
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  authToken: string | null;
  adminClaimed: boolean;
  adminEmailHint: string;
  currentUser: UserAccount;
  users: UserAccount[];
  switchRole: (role: UserRole) => Promise<void>;
  loginUser: (email: string, password?: string) => Promise<boolean>;
  registerUser: (
    name: string,
    email: string,
    role: UserRole,
    department: string,
    password?: string
  ) => Promise<boolean>;
  claimAdminAccount: (password: string, fullName?: string, email?: string) => Promise<boolean>;
  logoutUser: () => Promise<void>;
  items: LostFoundItem[];
  locations: CampusLocation[];
  weights: MatchWeights;
  setWeights: (w: MatchWeights) => void;
  matches: MatchResult[];
  agents: AgentState[];
  agentLogs: AgentLogEntry[];
  notifications: AppNotification[];
  unreadCount: number;
  verifications: VerificationSubmission[];
  geminiAvailable: boolean;
  isDemoRunning: boolean;
  activeVerificationMatch: MatchResult | null;
  openVerificationForMatch: (match: MatchResult) => void;
  closeVerificationModal: () => void;
  submitLostReport: (
    data: ReportPayload
  ) => Promise<{ item: LostFoundItem; topMatches: MatchResult[] }>;
  submitFoundReport: (
    data: ReportPayload
  ) => Promise<{ item: LostFoundItem; topMatches: MatchResult[] }>;
  runAiDetectiveDemo: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  saveVerificationSubmission: (submission: VerificationSubmission) => void;
  adminReviewVerification: (
    verificationId: string,
    decision: 'approved' | 'rejected',
    notes: string
  ) => Promise<void>;
  updateItemStatus: (itemId: string, status: RecoveryStage) => Promise<void>;
  toggleFlagItem: (itemId: string, reason?: string) => Promise<void>;
  deleteItem: (itemId: string) => Promise<void>;
  resetDemoData: () => void;
  refreshBackendData: () => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const VALID_PAGES: NavPage[] = [
  'home',
  'dashboard',
  'report-lost',
  'report-found',
  'find-item',
  'ai-detective',
  'campus-map',
  'notifications',
  'recovery-tracking',
  'analytics',
  'admin-panel',
  'settings',
];

function readInitialPage(): NavPage {
  const hash = window.location.hash.replace('#', '') as NavPage;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

function mapRoleToFrontend(backendRole: string): UserRole {
  if (backendRole === 'admin') return 'admin';
  if (backendRole === 'finder') return 'finder';
  return 'student';
}

function mapRoleToBackend(role: UserRole): 'user' | 'finder' | 'admin' {
  if (role === 'admin') return 'admin';
  if (role === 'finder') return 'finder';
  return 'user';
}

function mapAgentNameToId(agentName: string): AgentId {
  const lower = agentName.toLowerCase();
  if (lower.includes('image')) return 'image-detective';
  if (lower.includes('description')) return 'description-analyst';
  if (lower.includes('location')) return 'location-tracker';
  if (lower.includes('matching')) return 'matching-detective';
  if (lower.includes('verification')) return 'verification-agent';
  return 'recovery-coordinator';
}

function findLocationId(locationName: string): string {
  const match = CAMPUS_LOCATIONS.find(
    (l) =>
      l.name.toLowerCase() === (locationName || '').toLowerCase() ||
      (locationName || '').toLowerCase().includes(l.shortName.toLowerCase())
  );
  return match?.id || CAMPUS_LOCATIONS[0].id;
}

function mapBackendLostItem(doc: any): LostFoundItem {
  return {
    id: String(doc._id || doc.id),
    reportType: 'lost',
    title: doc.itemName || doc.title || 'Lost Item',
    category: doc.category || 'Other',
    description: doc.description || '',
    imageUrl: doc.imageUrl || undefined,
    imageAnalysis: doc.imageAnalysis
      ? {
          mode: doc.imageAnalysis.analysisMode === 'LIVE_AI' ? 'LIVE AI' : 'DEMO',
          category: doc.imageAnalysis.category || doc.category,
          primaryColors: [doc.imageAnalysis.color || doc.colour || 'Unknown'],
          shapeAndAppearance: doc.imageAnalysis.object || '',
          brandOrModel: doc.imageAnalysis.brand || doc.brand || 'Unspecified',
          identifyingCharacteristics: doc.imageAnalysis.features || [],
          featureSummary: doc.imageAnalysis.summary || '',
          keywords: [],
          confidenceNote: '',
        }
      : undefined,
    date: doc.dateLost || doc.date || '2026-12-10',
    time: doc.approximateTime || doc.time || '12:00',
    locationId: findLocationId(doc.location || ''),
    locationName: doc.location || 'Central Research Library',
    color: doc.colour || doc.color || 'Unknown',
    brandModel: doc.brand || doc.brandModel || 'Unspecified',
    hiddenCharacteristics: doc.hiddenIdentifyingCharacteristics,
    contactInfo: doc.contactInfo,
    reporterId: String(doc.ownerId || ''),
    reporterName: doc.ownerName || 'Campus Member',
    status: (doc.status as RecoveryStage) || 'Report Submitted',
    flagged: Boolean(doc.flagged),
    createdAt: doc.createdAt || new Date().toISOString(),
  };
}

function mapBackendFoundItem(doc: any): LostFoundItem {
  return {
    id: String(doc._id || doc.id),
    reportType: 'found',
    title: doc.itemName || doc.title || 'Found Item',
    category: doc.category || 'Other',
    description: doc.description || '',
    imageUrl: doc.imageUrl || undefined,
    imageAnalysis: doc.imageAnalysis
      ? {
          mode: doc.imageAnalysis.analysisMode === 'LIVE_AI' ? 'LIVE AI' : 'DEMO',
          category: doc.imageAnalysis.category || doc.category,
          primaryColors: [doc.imageAnalysis.color || doc.colour || 'Unknown'],
          shapeAndAppearance: doc.imageAnalysis.object || '',
          brandOrModel: doc.imageAnalysis.brand || doc.brand || 'Unspecified',
          identifyingCharacteristics: doc.imageAnalysis.features || [],
          featureSummary: doc.imageAnalysis.summary || '',
          keywords: [],
          confidenceNote: '',
        }
      : undefined,
    date: doc.dateFound || doc.date || '2026-12-10',
    time: doc.approximateTime || doc.time || '12:00',
    locationId: findLocationId(doc.location || ''),
    locationName: doc.location || 'Central Research Library',
    storageLocation: doc.currentStorageLocation || '',
    color: doc.colour || doc.color || 'Unknown',
    brandModel: doc.brand || doc.brandModel || 'Unspecified',
    hiddenCharacteristics: doc.privateFinderNotes,
    reporterId: String(doc.finderId || ''),
    reporterName: doc.finderName || 'Finder',
    status: (doc.status as RecoveryStage) || 'Report Submitted',
    flagged: Boolean(doc.flagged),
    createdAt: doc.createdAt || new Date().toISOString(),
  };
}

function mapBackendMatch(doc: any): MatchResult {
  return {
    id: String(doc._id || doc.id),
    lostItemId: String(doc.lostItemId),
    foundItemId: String(doc.foundItemId),
    confidenceScore: Number(doc.overallConfidenceScore ?? doc.confidenceScore ?? 0),
    breakdown: {
      image: Number(doc.imageSimilarityScore ?? 0),
      description: Number(doc.descriptionSimilarityScore ?? 0),
      category: Number(doc.categoryScore ?? 0),
      color: Number(doc.colourScore ?? 0),
      location: Number(doc.locationScore ?? 0),
      datetime: Number(doc.dateSimilarityScore ?? 0),
      brand: Number(doc.brandSimilarityScore ?? 0),
    },
    matchingTraits: Array.isArray(doc.matchingTraits) ? doc.matchingTraits : [],
    differences: Array.isArray(doc.differences) ? doc.differences : [],
    explanation: doc.matchingExplanation || doc.explanation || '',
    distanceMeters: Number(doc.distanceMeters ?? 0),
    createdAt: doc.createdAt || new Date().toISOString(),
  };
}

function mapBackendVerification(doc: any): VerificationSubmission {
  return {
    id: String(doc._id || doc.id),
    matchId: String(doc.matchId),
    lostItemId: String(doc.lostItemId),
    foundItemId: String(doc.foundItemId),
    claimantId: String(doc.ownerId || ''),
    claimantName: doc.claimantName || 'Claimant',
    questions: Array.isArray(doc.privateQuestions) ? doc.privateQuestions : [],
    answers: doc.submittedAnswers || {},
    evaluationScore: Number(doc.verificationResult?.score ?? 0),
    aiRecommendation: doc.verificationResult?.recommendation || 'needs_clarification',
    evaluationNotes: Array.isArray(doc.verificationResult?.notes) ? doc.verificationResult.notes : [],
    attemptCount: Number(doc.verificationAttempts ?? 0),
    status: doc.adminReviewStatus || 'pending_answers',
    adminNotes: doc.adminNotes || '',
    reviewedBy: doc.reviewedBy || '',
    createdAt: doc.createdAt || new Date().toISOString(),
    updatedAt: doc.updatedAt || new Date().toISOString(),
  };
}

const FindItContext = createContext<FindItContextValue | null>(null);

export const FindItProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<'dark' | 'light'>(() => {
    try {
      const saved = window.localStorage.getItem('findit_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });
  const [activePage, setActivePageState] = useState<NavPage>(readInitialPage);
  // JWT kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminClaimed, setAdminClaimed] = useState<boolean>(false);
  const [adminEmailHint, setAdminEmailHint] = useState<string>('elena.vance@northbridge.edu');
  const [users, setUsers] = useState<UserAccount[]>(DEMO_USERS);
  const [currentUser, setCurrentUser] = useState<UserAccount>(DEMO_USERS[0]);
  const [items, setItems] = useState<LostFoundItem[]>(INITIAL_ITEMS);
  const [weights, setWeightsState] = useState<MatchWeights>(DEFAULT_MATCH_WEIGHTS);
  const [backendMatches, setBackendMatches] = useState<MatchResult[]>([]);
  const [agents, setAgents] = useState<AgentState[]>(INITIAL_AGENTS);
  const [agentLogs, setAgentLogs] = useState<AgentLogEntry[]>(INITIAL_AGENT_LOGS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [verifications, setVerifications] = useState<VerificationSubmission[]>(INITIAL_VERIFICATIONS);
  const [geminiAvailable, setGeminiAvailable] = useState<boolean>(false);
  const [isDemoRunning, setIsDemoRunning] = useState<boolean>(false);
  const [activeVerificationMatch, setActiveVerificationMatch] = useState<MatchResult | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('findit_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((next: 'dark' | 'light') => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setActivePage = useCallback((page: NavPage) => {
    setActivePageState(page);
    window.location.hash = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '') as NavPage;
      if (VALID_PAGES.includes(hash)) {
        setActivePageState(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const refreshBackendData = useCallback(
    async (tokenOverride?: string | null, roleOverride?: UserRole) => {
      const token = tokenOverride !== undefined ? tokenOverride : authToken;
      const role = roleOverride || currentUser.role;

      try {
        const [lostRes, foundRes, matchRes, actRes] = await Promise.all([
          apiRequest<{ items: any[] }>('/api/lost-items', { token }),
          apiRequest<{ items: any[] }>('/api/found-items', { token }),
          apiRequest<{ matches: any[] }>('/api/matching', { token }),
          apiRequest<{ activities: any[] }>('/api/agents/activities', { token }),
        ]);

        const combinedItems = [
          ...(lostRes.items || []).map(mapBackendLostItem),
          ...(foundRes.items || []).map(mapBackendFoundItem),
        ].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));

        if (combinedItems.length > 0) {
          setItems(combinedItems);
        }

        if (Array.isArray(matchRes.matches)) {
          setBackendMatches(matchRes.matches.map(mapBackendMatch));
        }

        if (Array.isArray(actRes.activities) && actRes.activities.length > 0) {
          setAgentLogs(
            actRes.activities.map((a) => ({
              id: String(a._id),
              timestamp: new Date(a.createdAt || Date.now()).toTimeString().slice(0, 5),
              agentId: mapAgentNameToId(a.agentName),
              agentName: a.agentName,
              message: a.outputSummary || a.task,
              mode: a.mode === 'LIVE_AI' ? 'LIVE AI' : 'DEMO',
              caseRef: a.investigationId,
            }))
          );
        }

        if (token) {
          const notifRes = await apiRequest<{ notifications: any[] }>('/api/notifications', { token });
          if (Array.isArray(notifRes.notifications)) {
            setNotifications(
              notifRes.notifications.map((n) => ({
                id: String(n._id),
                type:
                  n.notificationType === 'potential_match'
                    ? 'match_found'
                    : n.notificationType,
                title: n.title,
                message: n.message,
                timestamp: n.createdAt || new Date().toISOString(),
                read: Boolean(n.readStatus),
                targetPage: (n.targetPage as NavPage) || 'notifications',
                relatedId: n.relatedId,
              }))
            );
          }

          if (role === 'admin') {
            const verRes = await apiRequest<{ verifications: any[] }>('/api/admin/verifications', {
              token,
            });
            if (Array.isArray(verRes.verifications)) {
              setVerifications(
                verRes.verifications.map((v) => ({
                  ...mapBackendVerification(v),
                  protectedLostTraits: v.protectedLostTraits,
                  protectedFoundNotes: v.protectedFoundNotes,
                  storageLocation: v.storageLocation,
                }))
              );
            }
          }
        }
      } catch {
        // Retain current state gracefully
      }
    },
    [authToken, currentUser.role]
  );

  // Initial health check, admin bootstrap status, and demo-user JWT session
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [health, bootstrap] = await Promise.all([
          apiRequest<any>('/api/health'),
          apiRequest<any>('/api/auth/bootstrap-status'),
        ]);
        if (cancelled) return;
        const live = Boolean(health?.geminiConfigured);
        setGeminiAvailable(live);
        setAdminClaimed(Boolean(bootstrap?.adminClaimed));
        if (bootstrap?.adminEmail) setAdminEmailHint(bootstrap.adminEmail);
        setAgents((prev) => prev.map((a) => ({ ...a, mode: live ? 'LIVE AI' : 'DEMO' })));

        if (health?.demoMode) {
          const demoSession = await apiRequest<{ token: string; user: any }>(
            '/api/auth/demo-session',
            { method: 'POST', body: { role: 'user' } }
          );
          if (cancelled) return;
          setAuthToken(demoSession.token);
          setCurrentUser({
            id: demoSession.user.id,
            name: demoSession.user.fullName,
            email: demoSession.user.email,
            role: mapRoleToFrontend(demoSession.user.role),
            campusId: demoSession.user.campusId || 'NB-2026-4108',
            department: demoSession.user.department || 'Computer Science',
            createdAt: demoSession.user.createdAt || new Date().toISOString(),
          });
          await refreshBackendData(demoSession.token, 'student');
        } else {
          await refreshBackendData(null, 'student');
        }
      } catch {
        // fallback gracefully
      }
    }
    init();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Socket.IO connection bound to current authenticated JWT token
  useEffect(() => {
    if (!authToken) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    const socket = io(getSocketOrigin(), {
      auth: { token: authToken },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('lost:item:created', (doc: any) => {
      const mapped = mapBackendLostItem(doc);
      setItems((prev) => (prev.some((i) => i.id === mapped.id) ? prev : [mapped, ...prev]));
    });

    socket.on('found:item:created', (doc: any) => {
      const mapped = mapBackendFoundItem(doc);
      setItems((prev) => (prev.some((i) => i.id === mapped.id) ? prev : [mapped, ...prev]));
    });

    socket.on('agent:started', (evt: any) => {
      const agentId = mapAgentNameToId(evt.agentName || '');
      setAgents((prev) =>
        prev.map((a) =>
          a.id === agentId
            ? { ...a, status: 'processing', currentTask: evt.task || a.currentTask }
            : a
        )
      );
    });

    socket.on('agent:activity', (act: any) => {
      const entry: AgentLogEntry = {
        id: String(act._id || `log_${Date.now()}`),
        timestamp: new Date(act.createdAt || Date.now()).toTimeString().slice(0, 5),
        agentId: mapAgentNameToId(act.agentName || ''),
        agentName: act.agentName,
        message: act.outputSummary || act.task,
        mode: act.mode === 'LIVE_AI' ? 'LIVE AI' : 'DEMO',
        caseRef: act.investigationId,
      };
      setAgentLogs((prev) => (prev.some((l) => l.id === entry.id) ? prev : [entry, ...prev].slice(0, 60)));
    });

    socket.on('agent:completed', (evt: any) => {
      const agentId = mapAgentNameToId(evt.agentName || '');
      setAgents((prev) =>
        prev.map((a) =>
          a.id === agentId
            ? {
                ...a,
                status: 'completed',
                currentTask: 'Ready for next investigation',
                latestActivity: evt.outputSummary || a.latestActivity,
                completedTasks: a.completedTasks + 1,
                mode: evt.mode === 'LIVE_AI' ? 'LIVE AI' : 'DEMO',
              }
            : a
        )
      );
    });

    socket.on('matching:completed', () => {
      refreshBackendData();
    });

    socket.on('notification:new', (n: any) => {
      const mapped: AppNotification = {
        id: String(n._id || `notif_${Date.now()}`),
        type: n.notificationType === 'potential_match' ? 'match_found' : n.notificationType,
        title: n.title,
        message: n.message,
        timestamp: n.createdAt || new Date().toISOString(),
        read: Boolean(n.readStatus),
        targetPage: (n.targetPage as NavPage) || 'notifications',
        relatedId: n.relatedId,
      };
      setNotifications((prev) => (prev.some((x) => x.id === mapped.id) ? prev : [mapped, ...prev]));
      pushToast(mapped.title, mapped.message, 'info');
    });

    socket.on('recovery:updated', () => {
      refreshBackendData();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [authToken, pushToast, refreshBackendData]);

  const setWeights = useCallback(
    (nextWeights: MatchWeights) => {
      setWeightsState(nextWeights);
      if (authToken) {
        apiRequest<{ matches: any[] }>('/api/matching/run', {
          method: 'POST',
          token: authToken,
          body: { weights: nextWeights },
        })
          .then((res) => {
            if (Array.isArray(res.matches)) {
              setBackendMatches(res.matches.map(mapBackendMatch));
            }
          })
          .catch(() => {
            // client fallback handles live slider preview
          });
      }
    },
    [authToken]
  );

  const matches = useMemo(() => {
    const isDefaultWeights =
      JSON.stringify(weights) === JSON.stringify(DEFAULT_MATCH_WEIGHTS);
    if (isDefaultWeights && backendMatches.length > 0) {
      return backendMatches;
    }
    return generateAllMatches(items, weights, CAMPUS_LOCATIONS, 42);
  }, [backendMatches, items, weights]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const switchRole = useCallback(
    async (role: UserRole) => {
      if (role === 'admin') {
        setActivePage('settings');
        pushToast(
          'Administrator Authentication',
          adminClaimed
            ? 'Sign in with your administrator email and password in Settings.'
            : 'Complete one-time administrator password setup in Settings.',
          'info'
        );
        return;
      }

      try {
        const res = await apiRequest<{ token: string; user: any }>('/api/auth/demo-session', {
          method: 'POST',
          body: { role: mapRoleToBackend(role) },
        });
        setAuthToken(res.token);
        const mappedUser: UserAccount = {
          id: res.user.id,
          name: res.user.fullName,
          email: res.user.email,
          role,
          campusId: res.user.campusId || '',
          department: res.user.department || '',
          createdAt: res.user.createdAt || new Date().toISOString(),
        };
        setCurrentUser(mappedUser);
        await refreshBackendData(res.token, role);
        pushToast('Switched Demo Account', `Signed in as ${mappedUser.name} (${role})`, 'info');
      } catch (err: any) {
        pushToast('Role Switch Failed', err.message, 'error');
      }
    },
    [adminClaimed, pushToast, refreshBackendData, setActivePage]
  );

  const loginUser = useCallback(
    async (email: string, password = '') => {
      try {
        const res = await apiRequest<{ token: string; user: any }>('/api/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        const role = mapRoleToFrontend(res.user.role);
        setAuthToken(res.token);
        setCurrentUser({
          id: res.user.id,
          name: res.user.fullName,
          email: res.user.email,
          role,
          campusId: res.user.campusId || '',
          department: res.user.department || '',
          createdAt: res.user.createdAt || new Date().toISOString(),
        });
        await refreshBackendData(res.token, role);
        pushToast('Signed In', `Welcome back, ${res.user.fullName}`, 'success');
        return true;
      } catch (err: any) {
        pushToast('Sign In Failed', err.message || 'Invalid credentials', 'error');
        return false;
      }
    },
    [pushToast, refreshBackendData]
  );

  const registerUser = useCallback(
    async (
      name: string,
      email: string,
      role: UserRole,
      department: string,
      password = 'CampusUser!2026'
    ) => {
      try {
        const res = await apiRequest<{ token: string; user: any }>('/api/auth/register', {
          method: 'POST',
          body: {
            fullName: name,
            email,
            password,
            role: role === 'finder' ? 'finder' : 'user',
            department,
          },
        });
        const mappedRole = mapRoleToFrontend(res.user.role);
        const mappedUser: UserAccount = {
          id: res.user.id,
          name: res.user.fullName,
          email: res.user.email,
          role: mappedRole,
          campusId: res.user.campusId || '',
          department: res.user.department || '',
          createdAt: res.user.createdAt || new Date().toISOString(),
        };
        setAuthToken(res.token);
        setUsers((prev) => [...prev, mappedUser]);
        setCurrentUser(mappedUser);
        await refreshBackendData(res.token, mappedRole);
        pushToast('Account Created', `Signed in as ${mappedUser.name}`, 'success');
        return true;
      } catch (err: any) {
        pushToast('Registration Failed', err.message, 'error');
        return false;
      }
    },
    [pushToast, refreshBackendData]
  );

  const claimAdminAccount = useCallback(
    async (password: string, fullName?: string, email?: string) => {
      try {
        const res = await apiRequest<{ token: string; user: any }>('/api/auth/claim-admin', {
          method: 'POST',
          body: { password, fullName, email },
        });
        setAuthToken(res.token);
        setAdminClaimed(true);
        setCurrentUser({
          id: res.user.id,
          name: res.user.fullName,
          email: res.user.email,
          role: 'admin',
          campusId: res.user.campusId || 'NB-STAFF-0042',
          department: res.user.department || 'Campus Security',
          createdAt: res.user.createdAt || new Date().toISOString(),
        });
        await refreshBackendData(res.token, 'admin');
        pushToast('Administrator Access Active', `Signed in as ${res.user.fullName}`, 'success');
        return true;
      } catch (err: any) {
        pushToast('Admin Claim Failed', err.message, 'error');
        return false;
      }
    },
    [pushToast, refreshBackendData]
  );

  const logoutUser = useCallback(async () => {
    try {
      if (authToken) {
        await apiRequest('/api/auth/logout', { method: 'POST', token: authToken });
      }
    } catch {
      // ignore
    }
    setAuthToken(null);
    pushToast('Signed Out', 'Session token cleared from memory.', 'info');
  }, [authToken, pushToast]);

  const submitLostReport = useCallback(
    async (data: ReportPayload) => {
      const loc = CAMPUS_LOCATIONS.find((l) => l.id === data.locationId) || CAMPUS_LOCATIONS[0];
      const formData = new FormData();
      formData.append('itemName', data.title);
      formData.append('category', data.category);
      formData.append('description', data.description);
      formData.append('colour', data.color);
      formData.append('brand', data.brandModel || '');
      formData.append('dateLost', data.date);
      formData.append('approximateTime', data.time || '12:00');
      formData.append('location', loc.name);
      formData.append('latitude', String(loc.lat));
      formData.append('longitude', String(loc.lng));
      formData.append('hiddenIdentifyingCharacteristics', data.hiddenCharacteristics || 'Private item detail');
      if (data.contactInfo) formData.append('contactInfo', data.contactInfo);
      if (data.imageFile) {
        formData.append('image', data.imageFile);
      } else if (data.imageUrl) {
        formData.append('imageBase64', data.imageUrl);
      }

      const res = await apiRequest<{ item: any; investigation: any }>('/api/lost-items', {
        method: 'POST',
        token: authToken,
        formData,
      });

      const savedItem = mapBackendLostItem(res.item);
      const topMatches = (res.investigation?.matches || []).map(mapBackendMatch);
      await refreshBackendData();
      pushToast(
        'Lost Report Saved & Analyzed',
        topMatches.length > 0
          ? `Found ${topMatches.length} candidate match(es) up to ${topMatches[0].confidenceScore}%.`
          : 'All six agents indexed your report.',
        topMatches.length > 0 ? 'success' : 'info'
      );
      return { item: savedItem, topMatches };
    },
    [authToken, pushToast, refreshBackendData]
  );

  const submitFoundReport = useCallback(
    async (data: ReportPayload) => {
      const loc = CAMPUS_LOCATIONS.find((l) => l.id === data.locationId) || CAMPUS_LOCATIONS[0];
      const formData = new FormData();
      formData.append('itemName', data.title);
      formData.append('category', data.category);
      formData.append('description', data.description);
      formData.append('colour', data.color);
      formData.append('brand', data.brandModel || '');
      formData.append('dateFound', data.date);
      formData.append('approximateTime', data.time || '12:00');
      formData.append('location', loc.name);
      formData.append('latitude', String(loc.lat));
      formData.append('longitude', String(loc.lng));
      formData.append('currentStorageLocation', data.storageLocation || loc.deskInfo);
      if (data.hiddenCharacteristics) formData.append('privateFinderNotes', data.hiddenCharacteristics);
      if (data.imageFile) {
        formData.append('image', data.imageFile);
      } else if (data.imageUrl) {
        formData.append('imageBase64', data.imageUrl);
      }

      const res = await apiRequest<{ item: any; investigation: any }>('/api/found-items', {
        method: 'POST',
        token: authToken,
        formData,
      });

      const savedItem = mapBackendFoundItem(res.item);
      const topMatches = (res.investigation?.matches || []).map(mapBackendMatch);
      await refreshBackendData();
      pushToast(
        'Found Report Saved & Matched',
        topMatches.length > 0
          ? `Matched ${topMatches.length} lost report(s) (${topMatches[0].confidenceScore}%).`
          : 'Storage location saved securely.',
        'success'
      );
      return { item: savedItem, topMatches };
    },
    [authToken, pushToast, refreshBackendData]
  );

  const openVerificationForMatch = useCallback((match: MatchResult) => {
    setActiveVerificationMatch(match);
  }, []);

  const closeVerificationModal = useCallback(() => {
    setActiveVerificationMatch(null);
  }, []);

  const runAiDetectiveDemo = useCallback(async () => {
    if (isDemoRunning) return;
    setIsDemoRunning(true);
    setActivePage('ai-detective');

    try {
      const res = await apiRequest<{ investigation: any }>('/api/agents/demo-run', {
        method: 'POST',
        token: authToken,
      });
      await refreshBackendData();
      const topMatchRaw = res.investigation?.matches?.[0];
      if (topMatchRaw) {
        openVerificationForMatch(mapBackendMatch(topMatchRaw));
      } else if (matches[0]) {
        openVerificationForMatch(matches[0]);
      }
      pushToast(
        'AI Detective Demo Completed',
        `Investigation ${res.investigation?.investigationId || ''} finished across all 6 agents.`,
        'success'
      );
    } catch (err: any) {
      pushToast('Demo Execution Notice', err.message || 'Sign in first to run live demo.', 'warning');
    } finally {
      setIsDemoRunning(false);
    }
  }, [
    authToken,
    isDemoRunning,
    matches,
    openVerificationForMatch,
    pushToast,
    refreshBackendData,
    setActivePage,
  ]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      if (authToken) {
        apiRequest(`/api/notifications/${id}/read`, { method: 'PUT', token: authToken }).catch(
          () => {}
        );
      }
    },
    [authToken]
  );

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (authToken) {
      await apiRequest('/api/notifications/read-all', { method: 'PUT', token: authToken }).catch(
        () => {}
      );
    }
    pushToast('Notifications Cleared', 'All notifications marked as read.', 'info');
  }, [authToken, pushToast]);

  const saveVerificationSubmission = useCallback(
    (submission: VerificationSubmission) => {
      setVerifications((prev) => {
        const idx = prev.findIndex((v) => v.matchId === submission.matchId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = submission;
          return next;
        }
        return [submission, ...prev];
      });
      refreshBackendData();
    },
    [refreshBackendData]
  );

  const adminReviewVerification = useCallback(
    async (verificationId: string, decision: 'approved' | 'rejected', notes: string) => {
      try {
        await apiRequest(`/api/admin/verifications/${verificationId}/${decision === 'approved' ? 'approve' : 'reject'}`, {
          method: 'PUT',
          token: authToken,
          body: { adminNotes: notes },
        });
        await refreshBackendData();
        pushToast(
          decision === 'approved' ? 'Recovery Approved' : 'Verification Rejected',
          decision === 'approved'
            ? 'Owner notified for secure desk handover.'
            : 'Case returned to candidate pool.',
          decision === 'approved' ? 'success' : 'warning'
        );
      } catch (err: any) {
        pushToast('Admin Action Failed', err.message, 'error');
      }
    },
    [authToken, pushToast, refreshBackendData]
  );

  const updateItemStatus = useCallback(
    async (itemId: string, status: RecoveryStage) => {
      const target = items.find((i) => i.id === itemId);
      if (!target) return;
      const endpoint =
        target.reportType === 'lost' ? `/api/lost-items/${itemId}` : `/api/found-items/${itemId}`;
      try {
        await apiRequest(endpoint, {
          method: 'PUT',
          token: authToken,
          body: { status },
        });
        await refreshBackendData();
        pushToast('Recovery Stage Updated', `Case moved to "${status}".`, 'success');
      } catch (err: any) {
        pushToast('Status Update Failed', err.message, 'error');
      }
    },
    [authToken, items, pushToast, refreshBackendData]
  );

  const toggleFlagItem = useCallback(
    async (itemId: string, reason?: string) => {
      const target = items.find((i) => i.id === itemId);
      if (!target) return;
      const endpoint =
        target.reportType === 'lost' ? `/api/lost-items/${itemId}` : `/api/found-items/${itemId}`;
      try {
        await apiRequest(endpoint, {
          method: 'PUT',
          token: authToken,
          body: { flagged: !target.flagged, flagReason: reason },
        });
        await refreshBackendData();
        pushToast('Report Moderation Updated', 'Flag status saved.', 'info');
      } catch (err: any) {
        pushToast('Moderation Failed', err.message, 'error');
      }
    },
    [authToken, items, pushToast, refreshBackendData]
  );

  const deleteItem = useCallback(
    async (itemId: string) => {
      const target = items.find((i) => i.id === itemId);
      if (!target) return;
      const endpoint =
        target.reportType === 'lost' ? `/api/lost-items/${itemId}` : `/api/found-items/${itemId}`;
      try {
        await apiRequest(endpoint, { method: 'DELETE', token: authToken });
        await refreshBackendData();
        pushToast('Report Removed', 'Item record permanently deleted.', 'warning');
      } catch (err: any) {
        pushToast('Delete Failed', err.message, 'error');
      }
    },
    [authToken, items, pushToast, refreshBackendData]
  );

  const resetDemoData = useCallback(() => {
    setWeightsState(DEFAULT_MATCH_WEIGHTS);
    refreshBackendData();
    pushToast('Data Refreshed', 'Synchronized with backend store.', 'info');
  }, [pushToast, refreshBackendData]);

  const value: FindItContextValue = {
    theme,
    setTheme,
    toggleTheme,
    activePage,
    setActivePage,
    authToken,
    adminClaimed,
    adminEmailHint,
    currentUser,
    users,
    switchRole,
    loginUser,
    registerUser,
    claimAdminAccount,
    logoutUser,
    items,
    locations: CAMPUS_LOCATIONS,
    weights,
    setWeights,
    matches,
    agents,
    agentLogs,
    notifications,
    unreadCount,
    verifications,
    geminiAvailable,
    isDemoRunning,
    activeVerificationMatch,
    openVerificationForMatch,
    closeVerificationModal,
    submitLostReport,
    submitFoundReport,
    runAiDetectiveDemo,
    markNotificationRead,
    markAllNotificationsRead,
    saveVerificationSubmission,
    adminReviewVerification,
    updateItemStatus,
    toggleFlagItem,
    deleteItem,
    resetDemoData,
    refreshBackendData,
    toasts,
    pushToast,
    dismissToast,
  };

  return <FindItContext.Provider value={value}>{children}</FindItContext.Provider>;
};

export function useFindIt() {
  const ctx = useContext(FindItContext);
  if (!ctx) throw new Error('useFindIt must be used within FindItProvider');
  return ctx;
}

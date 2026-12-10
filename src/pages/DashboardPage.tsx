import React from 'react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Bot, CheckCircle2, Package, ShieldCheck } from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import { ItemVisual } from '../components/ItemVisual';

const WEEKLY_DATA = [
  { day: 'Mon', lost: 4, found: 3, recovered: 2 },
  { day: 'Tue', lost: 6, found: 5, recovered: 4 },
  { day: 'Wed', lost: 5, found: 6, recovered: 3 },
  { day: 'Thu', lost: 8, found: 7, recovered: 5 },
  { day: 'Fri', lost: 7, found: 6, recovered: 6 },
  { day: 'Sat', lost: 3, found: 4, recovered: 3 },
  { day: 'Sun', lost: 4, found: 4, recovered: 3 },
];

export const DashboardPage: React.FC = () => {
  const {
    theme,
    items,
    matches,
    agents,
    agentLogs,
    notifications,
    verifications,
    setActivePage,
    openVerificationForMatch,
  } = useFindIt();

  const isDark = theme === 'dark';

  const lostItems = items.filter((i) => i.reportType === 'lost');
  const foundItems = items.filter((i) => i.reportType === 'found');
  const recoveredCount = items.filter(
    (i) => i.status === 'Item Returned' || i.status === 'Recovery Approved'
  ).length;
  const pendingVerifications = verifications.filter(
    (v) => v.status === 'pending_admin' || v.status === 'pending_answers'
  ).length;

  const stats = [
    { label: 'Total Lost Items', value: lostItems.length, accent: 'text-amber-600 dark:text-amber-300' },
    { label: 'Total Found Items', value: foundItems.length, accent: 'text-cyan-700 dark:text-cyan-300' },
    { label: 'Potential AI Matches', value: matches.length, accent: 'text-blue-600 dark:text-blue-400' },
    { label: 'Recovered Cases', value: recoveredCount, accent: 'text-emerald-700 dark:text-emerald-400' },
    { label: 'Pending Verifications', value: pendingVerifications, accent: 'text-violet-700 dark:text-violet-300' },
    { label: 'Active AI Agents', value: agents.length, accent: 'text-cyan-700 dark:text-cyan-400' },
  ];

  const topMatches = matches.slice(0, 3);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Investigation Command Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Real-time overview of campus reports, AI match recommendations, and recovery activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActivePage('report-lost')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            + Report Lost
          </button>
          <button
            type="button"
            onClick={() => setActivePage('report-found')}
            className="rounded-lg border border-cyan-300 bg-cyan-50 px-4 py-2 text-xs font-semibold text-cyan-900 hover:bg-cyan-100 dark:border-cyan-500/40 dark:bg-cyan-950/30 dark:text-cyan-200 dark:hover:bg-cyan-900/40"
          >
            + Report Found
          </button>
        </div>
      </div>

      {/* Animated KPI Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.04 }}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/65"
          >
            <p className="text-xs text-slate-600 dark:text-slate-400">{stat.label}</p>
            <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${stat.accent}`}>
              {stat.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Main Split: Weekly Analytics + AI Match Recommendations */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 xl:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Weekly Recovery Activity
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Lost reports vs. found submissions &amp; verified recoveries
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('analytics')}
              className="text-xs font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200"
            >
              Full Analytics →
            </button>
          </div>

          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_DATA}>
                <defs>
                  <linearGradient id="lostGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="recGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E293B' : '#E2E8F0'} />
                <XAxis dataKey="day" stroke={isDark ? '#64748B' : '#475569'} fontSize={12} />
                <YAxis stroke={isDark ? '#64748B' : '#475569'} fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: isDark ? '#1E293B' : '#CBD5E1',
                    color: isDark ? '#F8FAFC' : '#0F172A',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="lost" name="Lost Reports" stroke="#3B82F6" fill="url(#lostGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="found" name="Found Items" stroke="#8B5CF6" fillOpacity={0} strokeWidth={2} />
                <Area type="monotone" dataKey="recovered" name="Recovered" stroke="#06B6D4" fill="url(#recGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Match Recommendations */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Top AI Match Recommendations
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('find-item')}
              className="text-xs font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200"
            >
              View All ({matches.length}) →
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {topMatches.map((m) => {
              const lost = items.find((i) => i.id === m.lostItemId);
              const found = items.find((i) => i.id === m.foundItemId);
              if (!lost || !found) return null;
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{lost.title}</p>
                    <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                      {lost.locationName} · ~{m.distanceMeters}m apart
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                      {m.confidenceScore}%
                    </span>
                    <button
                      type="button"
                      onClick={() => openVerificationForMatch(m)}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      Verify
                    </button>
                  </div>
                </div>
              );
            })}
            {topMatches.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-600 dark:text-slate-400">
                No candidate matches above threshold yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Lost & Found Items + Investigations & Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent Lost &amp; Found Reports
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('find-item')}
              className="text-xs font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200"
            >
              Browse Catalog →
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {items.slice(0, 4).map((item) => (
              <div
                key={item.id}
                onClick={() => setActivePage('find-item')}
                className="group flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-cyan-500/35"
              >
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg">
                  <ItemVisual
                    imageUrl={item.imageUrl}
                    title={item.title}
                    category={item.category}
                    color={item.color}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-cyan-700 dark:text-cyan-300">
                    {item.reportType === 'lost' ? 'Lost' : 'Found'} · {item.date}
                  </p>
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="truncate text-xs text-slate-600 dark:text-slate-400">{item.locationName}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent Agent Activity &amp; Alerts
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('ai-detective')}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200"
            >
              <Bot className="h-3.5 w-3.5" />
              Control Center
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {agentLogs.slice(0, 4).map((log) => (
              <div key={log.id} className="border-b border-slate-200 pb-2.5 last:border-0 last:pb-0 dark:border-slate-800/80">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-cyan-700 dark:text-cyan-300">{log.agentName}</span>
                  <span className="font-mono text-slate-500 tabular-nums">{log.timestamp}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">{log.message}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <span>{notifications.filter((n) => !n.read).length} unread notifications</span>
            <button
              type="button"
              onClick={() => setActivePage('notifications')}
              className="inline-flex items-center gap-1 font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200"
            >
              Open Inbox <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Recovery Stage Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setActivePage('campus-map')}
          className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-colors hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-cyan-500/35"
        >
          <Package className="h-6 w-6 text-cyan-700 dark:text-cyan-400 shrink-0" />
          <div>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">Smart Campus Map</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Inspect lost &amp; found pins across 7 campus zones</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActivePage('recovery-tracking')}
          className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-colors hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-cyan-500/35"
        >
          <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">7-Stage Recovery Tracker</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Monitor cases from report through verified return</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActivePage('admin-panel')}
          className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-colors hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-cyan-500/35"
        >
          <ShieldCheck className="h-6 w-6 text-blue-600 dark:text-blue-400 shrink-0" />
          <div>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">Administrator Console</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Audit verification answers and approve releases</p>
          </div>
        </button>
      </div>
    </div>
  );
};

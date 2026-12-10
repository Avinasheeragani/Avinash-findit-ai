import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFindIt } from '../context/FindItContext';

const TIME_SERIES = {
  daily: [
    { label: '08:00', lost: 1, found: 1, recovered: 0 },
    { label: '10:00', lost: 3, found: 2, recovered: 1 },
    { label: '12:00', lost: 4, found: 3, recovered: 2 },
    { label: '14:00', lost: 2, found: 4, recovered: 2 },
    { label: '16:00', lost: 5, found: 3, recovered: 3 },
    { label: '18:00', lost: 3, found: 2, recovered: 2 },
  ],
  weekly: [
    { label: 'Mon', lost: 4, found: 3, recovered: 2 },
    { label: 'Tue', lost: 6, found: 5, recovered: 4 },
    { label: 'Wed', lost: 5, found: 6, recovered: 3 },
    { label: 'Thu', lost: 8, found: 7, recovered: 5 },
    { label: 'Fri', lost: 7, found: 6, recovered: 6 },
    { label: 'Sat', lost: 3, found: 4, recovered: 3 },
    { label: 'Sun', lost: 4, found: 4, recovered: 3 },
  ],
  monthly: [
    { label: 'Week 1', lost: 18, found: 14, recovered: 11 },
    { label: 'Week 2', lost: 24, found: 21, recovered: 17 },
    { label: 'Week 3', lost: 21, found: 19, recovered: 16 },
    { label: 'Week 4', lost: 27, found: 25, recovered: 21 },
  ],
};

const PIE_COLORS = ['#3B82F6', '#06B6D4', '#8B5CF6', '#10B981', '#F59E0B', '#64748B'];

export const AnalyticsPage: React.FC = () => {
  const { theme, items, agents, verifications } = useFindIt();
  const isDark = theme === 'dark';
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderColor: isDark ? '#1E293B' : '#CBD5E1',
    color: isDark ? '#F8FAFC' : '#0F172A',
    borderRadius: '0.75rem',
    fontSize: '12px',
  };
  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const axisStroke = isDark ? '#64748B' : '#475569';

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach((i) => {
      counts[i.category] = (counts[i.category] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [items]);

  const locationData = useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach((i) => {
      const short = i.locationName.split(' ').slice(0, 2).join(' ');
      counts[short] = (counts[short] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, reports]) => ({ name, reports }))
      .sort((a, b) => b.reports - a.reports);
  }, [items]);

  const agentData = useMemo(
    () =>
      agents.map((a) => ({
        name: a.name.replace(' Agent', ''),
        tasks: a.completedTasks,
      })),
    [agents]
  );

  const recoveredCount = items.filter(
    (i) => i.status === 'Item Returned' || i.status === 'Recovery Approved'
  ).length;
  const recoveryRate = items.length > 0 ? Math.round((recoveredCount / items.length) * 100) : 0;
  const approvedVerifications = verifications.filter((v) => v.status === 'approved').length;
  const verificationRate =
    verifications.length > 0 ? Math.round((approvedVerifications / verifications.length) * 100) : 88;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Analytics &amp; Reports
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Performance telemetry across campus hotspots, category trends, verification outcomes, and agent throughput.
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          {(['daily', 'weekly', 'monthly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                period === p
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <p className="text-xs text-slate-600 dark:text-slate-400">Successful Recovery Rate</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {recoveryRate}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <p className="text-xs text-slate-600 dark:text-slate-400">Average Matching Time</p>
          <p className="mt-1 font-mono text-2xl font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">1.8 sec</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <p className="text-xs text-slate-600 dark:text-slate-400">Verification Pass Rate</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
            {verificationRate}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <p className="text-xs text-slate-600 dark:text-slate-400">Agent Tasks Completed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-violet-700 dark:text-violet-300 tabular-nums">
            {agents.reduce((s, a) => s + a.completedTasks, 0)}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Lost vs. Found Items ({period})
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={TIME_SERIES[period]}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="label" stroke={axisStroke} fontSize={12} />
                <YAxis stroke={axisStroke} fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar dataKey="lost" name="Lost" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="found" name="Found" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="recovered" name="Recovered" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Most Frequently Lost Categories
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {categoryData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Locations with Highest Reports
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={locationData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis type="number" stroke={axisStroke} fontSize={12} />
                <YAxis dataKey="name" type="category" stroke={isDark ? '#94A3B8' : '#334155'} fontSize={11} width={115} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="reports" name="Reports" fill="#8B5CF6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Autonomous Agent Task Completion
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agentData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="name" stroke={axisStroke} fontSize={10} />
                <YAxis stroke={axisStroke} fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="tasks" name="Completed Tasks" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

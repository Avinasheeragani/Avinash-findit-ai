import React from 'react';
import { motion } from 'motion/react';
import {
  Bot,
  Camera,
  CheckCircle2,
  FileSearch,
  Loader2,
  Lock,
  MapPin,
  Radar,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { AgentId } from '../types/findit';

const AGENT_ICONS: Record<AgentId, React.ComponentType<{ className?: string }>> = {
  'image-detective': Camera,
  'description-analyst': FileSearch,
  'location-tracker': MapPin,
  'matching-detective': Radar,
  'verification-agent': Lock,
  'recovery-coordinator': ShieldCheck,
};

export const AiDetectivePage: React.FC = () => {
  const { agents, agentLogs, runAiDetectiveDemo, isDemoRunning, geminiAvailable, setActivePage } =
    useFindIt();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            AI Detective Control Center
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Six specialized autonomous agents coordinating visual extraction, semantic parsing, geospatial correlation, confidence scoring, private verification, and recovery handover.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActivePage('find-item')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Inspect Ranked Matches
          </button>
          <button
            type="button"
            onClick={runAiDetectiveDemo}
            disabled={isDemoRunning}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 dark:to-cyan-500 px-5 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {isDemoRunning ? 'Running 6-Agent Investigation...' : 'Run AI Detective Demo'}
          </button>
        </div>
      </div>

      {/* Mode Clarity Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-white px-4 py-3 text-xs shadow-xs dark:border-cyan-500/25 dark:bg-slate-900/70">
        <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
          <Bot className="h-4 w-4 text-cyan-700 dark:text-cyan-400" />
          <span>
            Engine Mode:{' '}
            <strong className="text-cyan-700 dark:text-cyan-300">
              {geminiAvailable
                ? 'LIVE AI (Gemini Vision & Text API active for perception & verification)'
                : 'DEMO MODE (Deterministic multi-agent pipeline active; configure GEMINI_API_KEY for live model calls)'}
            </strong>
          </span>
        </div>
        <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
          {agents.reduce((acc, a) => acc + a.completedTasks, 0)} Total Tasks Completed
        </span>
      </div>

      {/* Six Agent Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent, idx) => {
          const Icon = AGENT_ICONS[agent.id] || Bot;
          const isProcessing = agent.status === 'processing';
          return (
            <motion.div
              key={agent.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              className={`rounded-xl border p-5 shadow-xs transition-colors ${
                isProcessing
                  ? 'border-cyan-400 bg-cyan-50/70 shadow-lg shadow-cyan-500/10 dark:border-cyan-400/70 dark:bg-blue-950/45'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/65'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-500/30 dark:bg-slate-950 dark:text-cyan-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {agent.name}
                    </h2>
                    <p className="text-xs text-cyan-700 dark:text-cyan-400">{agent.roleTitle}</p>
                  </div>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                    agent.mode === 'LIVE AI'
                      ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/25 dark:bg-slate-800 dark:text-amber-300'
                  }`}
                >
                  {agent.mode}
                </span>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Status</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100 capitalize">
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-600 dark:text-cyan-400" />
                        Processing
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        {agent.status}
                      </>
                    )}
                  </span>
                </div>

                <div>
                  <p className="text-slate-600 dark:text-slate-400">Current Task</p>
                  <p className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">{agent.currentTask}</p>
                </div>

                <div>
                  <p className="text-slate-600 dark:text-slate-400">Latest Activity</p>
                  <p className="mt-0.5 text-slate-700 dark:text-slate-300">{agent.latestActivity}</p>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-600 dark:text-slate-400">Completed Tasks</span>
                  <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                    {agent.completedTasks}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Live Agent Communication Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Agent Communication Timeline
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Chronological handoffs recorded across the shared investigation bus
            </p>
          </div>
          <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {agentLogs.length} Events
          </span>
        </div>

        <div className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-2">
          {agentLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800/80 dark:bg-slate-950/60 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-400 tabular-nums">
                    {log.timestamp}
                  </span>
                  <span className="text-slate-400 dark:text-slate-500">·</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{log.agentName}</span>
                  {log.caseRef && (
                    <>
                      <span className="text-slate-400 dark:text-slate-500">·</span>
                      <span className="font-mono text-slate-600 dark:text-slate-400">{log.caseRef}</span>
                    </>
                  )}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{log.message}</p>
              </div>
              <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {log.mode}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

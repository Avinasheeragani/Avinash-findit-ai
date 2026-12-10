import React, { useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { RecoveryStage } from '../types/findit';

const STAGES: RecoveryStage[] = [
  'Report Submitted',
  'AI Analysis',
  'Potential Match Found',
  'Ownership Verification',
  'Administrator Review',
  'Recovery Approved',
  'Item Returned',
];

export const RecoveryTrackingPage: React.FC = () => {
  const { items, currentUser, updateItemStatus } = useFindIt();
  const [filterType, setFilterType] = useState<'all' | 'lost' | 'found'>('lost');

  const trackedItems = items.filter((item) => {
    if (item.flagged) return false;
    if (filterType !== 'all' && item.reportType !== filterType) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Recovery Tracking
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            End-to-end 7-stage progress tracker from initial report to verified physical return.
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          {(['lost', 'found', 'all'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                filterType === t
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {t === 'all' ? 'All Cases' : `${t} Reports`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5">
        {trackedItems.map((item) => {
          const activeStageIndex = Math.max(0, STAGES.indexOf(item.status));
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/65"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-cyan-700 dark:text-cyan-300">
                    {item.reportType === 'lost' ? 'Lost Case' : 'Found Case'} · {item.category} · {item.locationName}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h2>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Stage {activeStageIndex + 1}/7 · {item.status}
                  </span>
                  {currentUser.role === 'admin' && (
                    <select
                      value={item.status}
                      onChange={(e) => updateItemStatus(item.id, e.target.value as RecoveryStage)}
                      aria-label={`Update status for ${item.title}`}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-cyan-400"
                    >
                      {STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* 7-Stage Visual Stepper */}
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {STAGES.map((stage, idx) => {
                  const completed = idx <= activeStageIndex;
                  const current = idx === activeStageIndex;
                  return (
                    <div
                      key={stage}
                      className={`rounded-lg border p-2.5 text-xs transition-colors ${
                        current
                          ? 'border-cyan-400 bg-blue-50 text-blue-900 dark:border-cyan-400/70 dark:bg-blue-950/60 dark:text-cyan-200'
                          : completed
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/25 dark:text-emerald-300'
                            : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px]">0{idx + 1}</span>
                        {completed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600" />
                        )}
                      </div>
                      <p className="mt-1.5 font-medium leading-tight">{stage}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

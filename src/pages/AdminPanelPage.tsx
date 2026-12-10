import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  Lock,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { VerificationSubmission } from '../types/findit';

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'approve' | 'reject' | 'danger';
  onConfirm: () => void;
}

export const AdminPanelPage: React.FC = () => {
  const {
    currentUser,
    switchRole,
    items,
    matches,
    verifications,
    adminReviewVerification,
    updateItemStatus,
    toggleFlagItem,
    deleteItem,
  } = useFindIt();

  const [tab, setTab] = useState<'verifications' | 'reports' | 'matches'>('verifications');
  const [adminNotesMap, setAdminNotesMap] = useState<Record<string, string>>({});
  const [confirmAction, setConfirmAction] = useState<ConfirmState | null>(null);

  if (currentUser.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
        <Lock className="mx-auto h-10 w-10 text-cyan-700 dark:text-cyan-400" />
        <h1 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
          Administrator Role Required
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          You are currently signed in as <strong className="text-slate-900 dark:text-white">{currentUser.name}</strong> ({currentUser.role}). Sign in with Administrator credentials in Settings to audit ownership verification answers and approve item releases.
        </p>
        <button
          type="button"
          onClick={() => switchRole('admin')}
          className="mt-5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 dark:to-cyan-500 px-5 py-2.5 text-xs font-semibold text-white hover:opacity-95"
        >
          Go to Administrator Sign In
        </button>
      </div>
    );
  }

  const handleDecision = (
    ver: VerificationSubmission,
    decision: 'approved' | 'rejected'
  ) => {
    const notes = adminNotesMap[ver.id] || '';
    setConfirmAction({
      title: decision === 'approved' ? 'Approve Ownership Release?' : 'Reject Ownership Claim?',
      description:
        decision === 'approved'
          ? `This confirms ${ver.claimantName}'s answers match the protected item traits and authorizes desk handover.`
          : `This rejects the current verification submission and returns the report to candidate matching.`,
      confirmLabel: decision === 'approved' ? 'Confirm Approval' : 'Confirm Rejection',
      tone: decision === 'approved' ? 'approve' : 'reject',
      onConfirm: () => {
        adminReviewVerification(ver.id, decision, notes);
        setConfirmAction(null);
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Administrator Console
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Audit private verification evidence, moderate reports, and authorize physical campus vault releases.
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              ['verifications', `Verifications (${verifications.length})`],
              ['reports', `All Reports (${items.length})`],
              ['matches', `Matches (${matches.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                tab === id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Verification Audit Queue */}
      {tab === 'verifications' && (
        <div className="space-y-4">
          {verifications.map((ver) => {
            const lost = items.find((i) => i.id === ver.lostItemId);
            const found = items.find((i) => i.id === ver.foundItemId);
            return (
              <div
                key={ver.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/65"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <p className="text-xs text-cyan-700 dark:text-cyan-300">
                      Claimant: {ver.claimantName} · Attempt {ver.attemptCount} · Status:{' '}
                      <span className="font-semibold uppercase">{ver.status.replace('_', ' ')}</span>
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                      {lost?.title || 'Lost Item'} ↔ {found?.title || 'Found Item'}
                    </h2>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-600 dark:text-slate-400">AI Verification Alignment</p>
                    <p className="font-mono text-xl font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                      {ver.evaluationScore}/100
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Protected Hidden Reference Traits (Admin Only) */}
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/25 dark:bg-amber-950/15">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                      <Lock className="h-3.5 w-3.5" />
                      Protected Reference Traits (Admin View Only)
                    </p>
                    <p className="mt-2 text-sm text-slate-800 dark:text-slate-200">
                      <strong className="text-slate-900 dark:text-white">Lost Report Secret:</strong>{' '}
                      {ver.protectedLostTraits || lost?.hiddenCharacteristics || 'Protected'}
                    </p>
                    {(ver.protectedFoundNotes || found?.hiddenCharacteristics) && (
                      <p className="mt-2 text-sm text-slate-800 dark:text-slate-200">
                        <strong className="text-slate-900 dark:text-white">Found Desk Note:</strong>{' '}
                        {ver.protectedFoundNotes || found?.hiddenCharacteristics}
                      </p>
                    )}
                    {(ver.storageLocation || found?.storageLocation) && (
                      <p className="mt-2 text-xs text-cyan-700 dark:text-cyan-300">
                        Vault Location: {ver.storageLocation || found?.storageLocation}
                      </p>
                    )}
                  </div>

                  {/* Claimant Submitted Answers */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70">
                    <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                      Claimant Verification Answers
                    </p>
                    <div className="mt-2 space-y-2.5">
                      {ver.questions.map((q) => (
                        <div key={q.id} className="text-xs">
                          <p className="text-slate-600 dark:text-slate-400">{q.question}</p>
                          <p className="mt-0.5 font-medium text-slate-900 dark:text-white">
                            {ver.answers[q.id] || '—'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {ver.status === 'pending_admin' ? (
                  <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <input
                      type="text"
                      value={adminNotesMap[ver.id] || ''}
                      onChange={(e) =>
                        setAdminNotesMap((prev) => ({ ...prev, [ver.id]: e.target.value }))
                      }
                      placeholder="Optional handover instructions or rejection note..."
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDecision(ver, 'rejected')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200 dark:hover:bg-rose-900/40"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject Claim
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(ver, 'approved')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve Release
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <span>
                      Reviewed by {ver.reviewedBy || 'Admin'} · {ver.adminNotes || 'Decision recorded'}
                    </span>
                    {ver.status === 'approved' && lost && lost.status !== 'Item Returned' && (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmAction({
                            title: 'Confirm Physical Return?',
                            description: `Mark "${lost.title}" as physically returned to ${ver.claimantName}?`,
                            confirmLabel: 'Mark Returned',
                            tone: 'approve',
                            onConfirm: () => {
                              updateItemStatus(lost.id, 'Item Returned');
                              if (found) updateItemStatus(found.id, 'Item Returned');
                              setConfirmAction(null);
                            },
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 font-semibold text-white hover:bg-blue-500"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Mark Item Returned
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Manage All Reports Table */}
      {tab === 'reports' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono uppercase text-cyan-700 dark:text-cyan-300">
                    {item.reportType}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {item.title}
                    {item.flagged && (
                      <span className="ml-2 text-rose-600 dark:text-rose-400">(Flagged)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{item.category}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{item.locationName}</td>
                  <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400 tabular-nums">{item.date}</td>
                  <td className="px-4 py-3 text-slate-800 dark:text-slate-200">{item.status}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleFlagItem(item.id, 'Flagged during admin review')}
                        className="rounded p-1.5 text-amber-600 hover:bg-slate-100 dark:text-amber-300 dark:hover:bg-slate-800"
                        title="Flag / Unflag Report"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            title: 'Delete Report Permanently?',
                            description: `Remove "${item.title}" from the campus database?`,
                            confirmLabel: 'Delete Report',
                            tone: 'danger',
                            onConfirm: () => {
                              deleteItem(item.id);
                              setConfirmAction(null);
                            },
                          })
                        }
                        className="rounded p-1.5 text-rose-600 hover:bg-slate-100 dark:text-rose-400 dark:hover:bg-slate-800"
                        title="Delete Report"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Possible Matches Table */}
      {tab === 'matches' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/65">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Lost Item</th>
                <th className="px-4 py-3 font-medium">Found Item</th>
                <th className="px-4 py-3 font-medium">Distance</th>
                <th className="px-4 py-3 text-right font-medium">Confidence</th>
                <th className="px-4 py-3 font-medium">Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {matches.map((m) => {
                const lost = items.find((i) => i.id === m.lostItemId);
                const found = items.find((i) => i.id === m.foundItemId);
                return (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{lost?.title}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{found?.title}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                      ~{m.distanceMeters}m
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                      {m.confidenceScore}%
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{m.explanation}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#0B1224]">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 text-amber-500 dark:text-amber-400" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {confirmAction.title}
              </h3>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{confirmAction.description}</p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAction.onConfirm}
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                  confirmAction.tone === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                {confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

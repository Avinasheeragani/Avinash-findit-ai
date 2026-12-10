import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, ShieldCheck, X } from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import type { VerificationQuestion, VerificationSubmission } from '../types/findit';
import { apiRequest } from '../utils/apiClient';
import { ItemVisual } from './ItemVisual';

const MAX_ATTEMPTS = 3;

export const VerificationModal: React.FC = () => {
  const {
    activeVerificationMatch,
    closeVerificationModal,
    items,
    authToken,
    currentUser,
    saveVerificationSubmission,
    pushToast,
  } = useFindIt();

  const [questions, setQuestions] = useState<VerificationQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modeLabel, setModeLabel] = useState<'LIVE AI' | 'DEMO'>('DEMO');
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [resultSummary, setResultSummary] = useState<VerificationSubmission | null>(null);

  const lostItem = items.find((i) => i.id === activeVerificationMatch?.lostItemId);
  const foundItem = items.find((i) => i.id === activeVerificationMatch?.foundItemId);

  useEffect(() => {
    if (!activeVerificationMatch || !lostItem || !foundItem || !authToken) {
      setQuestions([]);
      setAnswers({});
      setResultSummary(null);
      return;
    }

    setResultSummary(null);
    setAnswers({});
    setLoadingQuestions(true);

    apiRequest<{ verification: any }>(
      `/api/verification/${activeVerificationMatch.id}/start`,
      { method: 'POST', token: authToken }
    )
      .then((res) => {
        const ver = res.verification;
        setQuestions(Array.isArray(ver?.privateQuestions) ? ver.privateQuestions : []);
        setAttemptsUsed(Number(ver?.verificationAttempts || 0));
        setModeLabel(ver?.verificationResult?.mode === 'LIVE_AI' ? 'LIVE AI' : 'DEMO');
        if (ver?.adminReviewStatus === 'pending_admin' || ver?.adminReviewStatus === 'approved') {
          setResultSummary({
            id: String(ver._id),
            matchId: String(ver.matchId),
            lostItemId: String(ver.lostItemId),
            foundItemId: String(ver.foundItemId),
            claimantId: String(ver.ownerId),
            claimantName: ver.claimantName || currentUser.name,
            questions: ver.privateQuestions || [],
            answers: ver.submittedAnswers || {},
            evaluationScore: ver.verificationResult?.score || 0,
            aiRecommendation: ver.verificationResult?.recommendation || 'recommend_admin_review',
            evaluationNotes: ver.verificationResult?.notes || [],
            attemptCount: ver.verificationAttempts || 1,
            status: ver.adminReviewStatus,
            createdAt: ver.createdAt || new Date().toISOString(),
            updatedAt: ver.updatedAt || new Date().toISOString(),
          });
        }
      })
      .catch((err) => {
        pushToast('Verification Init Notice', err.message, 'warning');
      })
      .finally(() => setLoadingQuestions(false));
  }, [activeVerificationMatch, authToken, currentUser.name, foundItem, lostItem, pushToast]);

  if (!activeVerificationMatch || !lostItem || !foundItem) return null;

  const attemptsLocked = attemptsUsed >= MAX_ATTEMPTS && resultSummary?.status === 'rejected';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (attemptsLocked || !authToken) return;

    const allAnswered = questions.every((q) => (answers[q.id] || '').trim().length >= 2);
    if (!allAnswered) {
      pushToast('Incomplete Answers', 'Please answer every ownership question before submitting.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ verification: any }>(
        `/api/verification/${activeVerificationMatch.id}/submit`,
        {
          method: 'POST',
          token: authToken,
          body: { answers },
        }
      );

      const ver = res.verification;
      const mapped: VerificationSubmission = {
        id: String(ver._id),
        matchId: String(ver.matchId),
        lostItemId: String(ver.lostItemId),
        foundItemId: String(ver.foundItemId),
        claimantId: String(ver.ownerId),
        claimantName: ver.claimantName || currentUser.name,
        questions: ver.privateQuestions || questions,
        answers: ver.submittedAnswers || answers,
        evaluationScore: ver.verificationResult?.score ?? 60,
        aiRecommendation: ver.verificationResult?.recommendation || 'recommend_admin_review',
        evaluationNotes: ver.verificationResult?.notes || ['Queued for Administrator review.'],
        attemptCount: ver.verificationAttempts || attemptsUsed + 1,
        status: ver.adminReviewStatus || 'pending_admin',
        createdAt: ver.createdAt || new Date().toISOString(),
        updatedAt: ver.updatedAt || new Date().toISOString(),
      };

      setAttemptsUsed(mapped.attemptCount);
      saveVerificationSubmission(mapped);
      setResultSummary(mapped);
      pushToast(
        'Verification Sent to Administrator',
        'AI cannot auto-approve ownership. An administrator will review your answers.',
        'success'
      );
    } catch (err: any) {
      pushToast('Verification Error', err.message || 'Could not submit verification.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-slate-950/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verification-modal-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white dark:border-cyan-500/25 dark:bg-[#0B1224] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
              Private Ownership Verification · {modeLabel} Mode
            </p>
            <h2 id="verification-modal-title" className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              Verify Ownership: {lostItem.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeVerificationModal}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close verification modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 dark:border-blue-500/25 dark:bg-blue-950/35 p-3.5 text-xs text-slate-700 dark:text-slate-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-cyan-400" />
          <p>
            <strong className="text-slate-900 dark:text-white">Zero-Leak Security Policy:</strong> Confidence score ({activeVerificationMatch.confidenceScore}%) is never proof of ownership. Expected traits are hashed on the server and require Administrator approval ({attemptsUsed}/{MAX_ATTEMPTS} attempts used).
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
            <ItemVisual
              imageUrl={lostItem.imageUrl}
              title={lostItem.title}
              category={lostItem.category}
              color={lostItem.color}
              className="h-28 w-full"
            />
            <div className="p-3">
              <p className="text-xs text-amber-700 dark:text-amber-300">Lost Report · {lostItem.date}</p>
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{lostItem.title}</p>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
            <ItemVisual
              imageUrl={foundItem.imageUrl}
              title={foundItem.title}
              category={foundItem.category}
              color={foundItem.color}
              className="h-28 w-full"
            />
            <div className="p-3">
              <p className="text-xs text-cyan-700 dark:text-cyan-300">Found Item · {foundItem.date}</p>
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{foundItem.title}</p>
            </div>
          </div>
        </div>

        {attemptsLocked ? (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-500/35 dark:bg-rose-950/30 p-4 text-sm text-rose-800 dark:text-rose-200">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              Maximum Verification Attempts Reached
            </div>
            <p className="mt-1 text-xs text-rose-700 dark:text-rose-200/80">
              Visit Founders Admin Office Room 104 with photo identification.
            </p>
          </div>
        ) : resultSummary ? (
          <div className="mt-5 space-y-4 rounded-xl border border-cyan-200 bg-slate-50 dark:border-cyan-500/30 dark:bg-slate-900/70 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-700 dark:text-cyan-300">
                <ShieldCheck className="h-5 w-5" />
                <span className="font-display font-semibold text-slate-900 dark:text-white">
                  Verification Queued for Administrator Review
                </span>
              </div>
              <span className="font-mono text-sm font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                {resultSummary.evaluationScore}/100 Alignment
              </span>
            </div>
            <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              {resultSummary.evaluationNotes.map((note, idx) => (
                <p key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                  <span>{note}</span>
                </p>
              ))}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Status: <strong className="text-slate-900 dark:text-slate-200">{resultSummary.status.replace('_', ' ')}</strong> · Attempt {resultSummary.attemptCount} of {MAX_ATTEMPTS}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeVerificationModal}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
              >
                Done
              </button>
            </div>
          </div>
        ) : loadingQuestions ? (
          <div className="mt-6 space-y-3">
            <div className="h-14 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800/80" />
            <div className="h-14 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800/80" />
            <div className="h-14 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800/80" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {questions.map((q, idx) => (
              <div key={q.id} className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                  {idx + 1}. {q.question}
                </label>
                <p className="text-xs text-slate-600 dark:text-slate-400">{q.hint}</p>
                <input
                  type="text"
                  required
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Enter your private verification answer..."
                  className="w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-cyan-500 dark:focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-500 dark:focus:ring-cyan-400"
                />
              </div>
            ))}
            <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
              <button
                type="button"
                onClick={closeVerificationModal}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 dark:to-cyan-500 px-5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? 'Evaluating Answers...' : 'Submit for Admin Review'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

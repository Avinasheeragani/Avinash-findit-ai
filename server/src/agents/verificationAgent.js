import { repos } from '../models/index.js';
import { buildExpectedHashes, generatePrivateQuestions } from '../services/verificationService.js';

export async function runVerificationAgent(context) {
  const start = Date.now();
  const { topMatch, lostItem, foundItem } = context;

  if (!topMatch || !lostItem || !foundItem) {
    return {
      agentName: 'Ownership Verification Agent',
      mode: 'DEMO',
      executionTimeMs: Date.now() - start,
      output: { prepared: false },
      inputSummary: 'No match candidate to verify',
      outputSummary: 'Standby: awaiting high-confidence match candidate.',
    };
  }

  const existing = await repos.verifications.findOne({ matchId: String(topMatch._id) });
  if (existing) {
    return {
      agentName: 'Ownership Verification Agent',
      mode: existing.verificationResult?.mode || 'DEMO',
      executionTimeMs: Date.now() - start,
      output: { prepared: true, verificationId: String(existing._id), reused: true },
      inputSummary: `Match ${String(topMatch._id)} (${topMatch.overallConfidenceScore}%)`,
      outputSummary: 'Verification session already prepared and locked against hidden traits.',
    };
  }

  const { mode, questions } = await generatePrivateQuestions(lostItem);
  const { expectedAnswerHashes, expectedKeywords } = await buildExpectedHashes(lostItem);

  const verification = await repos.verifications.create({
    matchId: String(topMatch._id),
    lostItemId: String(lostItem._id),
    foundItemId: String(foundItem._id),
    ownerId: String(lostItem.ownerId),
    claimantName: lostItem.ownerName || 'Potential Owner',
    privateQuestions: questions,
    expectedAnswerHashes,
    expectedKeywords,
    submittedAnswers: {},
    verificationAttempts: 0,
    maxAttempts: 3,
    verificationResult: {
      score: 0,
      recommendation: 'pending',
      notes: [],
      mode,
    },
    adminReviewStatus: 'pending_answers',
  });

  return {
    agentName: 'Ownership Verification Agent',
    mode,
    executionTimeMs: Date.now() - start,
    output: { prepared: true, verificationId: String(verification._id), questionCount: questions.length },
    inputSummary: `Match ${String(topMatch._id)} (${topMatch.overallConfidenceScore}%)`,
    outputSummary: `${mode}: Prepared ${questions.length} zero-leak private verification questions.`,
  };
}

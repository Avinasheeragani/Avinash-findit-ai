import mongoose from 'mongoose';

const verificationSchema = new mongoose.Schema(
  {
    matchId: { type: mongoose.Schema.Types.Mixed, required: true, index: true },
    lostItemId: { type: mongoose.Schema.Types.Mixed, required: true },
    foundItemId: { type: mongoose.Schema.Types.Mixed, required: true },
    ownerId: { type: mongoose.Schema.Types.Mixed, required: true, index: true },
    claimantName: { type: String, default: '' },
    privateQuestions: {
      type: [
        {
          id: { type: String, required: true },
          question: { type: String, required: true },
          hint: { type: String, default: '' },
        },
      ],
      default: [],
    },
    // Securely hashed normalized expected answers/phrases (never returned in public API responses)
    expectedAnswerHashes: { type: [String], default: [] },
    expectedKeywords: { type: [String], default: [] },
    submittedAnswers: { type: mongoose.Schema.Types.Mixed, default: {} },
    verificationAttempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 3 },
    verificationResult: {
      score: { type: Number, default: 0 },
      recommendation: {
        type: String,
        enum: ['pending', 'recommend_admin_review', 'needs_clarification', 'insufficient_match'],
        default: 'pending',
      },
      notes: { type: [String], default: [] },
      mode: { type: String, enum: ['LIVE_AI', 'DEMO'], default: 'DEMO' },
    },
    adminReviewStatus: {
      type: String,
      enum: ['pending_answers', 'pending_admin', 'approved', 'rejected'],
      default: 'pending_answers',
    },
    adminNotes: { type: String, default: '' },
    reviewedBy: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Verification =
  mongoose.models.Verification || mongoose.model('Verification', verificationSchema);

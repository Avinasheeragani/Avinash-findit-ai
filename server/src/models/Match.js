import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    lostItemId: { type: mongoose.Schema.Types.Mixed, required: true, index: true },
    foundItemId: { type: mongoose.Schema.Types.Mixed, required: true, index: true },
    overallConfidenceScore: { type: Number, required: true, min: 0, max: 100 },
    imageSimilarityScore: { type: Number, required: true, min: 0, max: 100 },
    descriptionSimilarityScore: { type: Number, required: true, min: 0, max: 100 },
    categoryScore: { type: Number, required: true, min: 0, max: 100 },
    colourScore: { type: Number, required: true, min: 0, max: 100 },
    locationScore: { type: Number, required: true, min: 0, max: 100 },
    dateSimilarityScore: { type: Number, required: true, min: 0, max: 100 },
    brandSimilarityScore: { type: Number, required: true, min: 0, max: 100 },
    distanceMeters: { type: Number, default: 0 },
    matchingTraits: { type: [String], default: [] },
    matchingExplanation: { type: String, required: true },
    differences: { type: [String], default: [] },
    mode: { type: String, enum: ['LIVE_AI', 'DEMO'], default: 'DEMO' },
    recommendation: { type: String, default: 'Ownership verification required' },
    status: {
      type: String,
      enum: ['pending', 'verification_in_progress', 'verified', 'rejected', 'resolved'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

matchSchema.index({ lostItemId: 1, foundItemId: 1 }, { unique: true });

export const Match = mongoose.models.Match || mongoose.model('Match', matchSchema);

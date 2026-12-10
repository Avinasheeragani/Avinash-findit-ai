import mongoose from 'mongoose';

const recoverySchema = new mongoose.Schema(
  {
    matchId: { type: mongoose.Schema.Types.Mixed, required: true, index: true },
    lostItemId: { type: mongoose.Schema.Types.Mixed, required: true },
    foundItemId: { type: mongoose.Schema.Types.Mixed, required: true },
    ownerId: { type: mongoose.Schema.Types.Mixed, required: true },
    finderId: { type: mongoose.Schema.Types.Mixed, required: true },
    recoveryStatus: {
      type: String,
      enum: [
        'Match Detected',
        'Owner Notified',
        'Ownership Verification',
        'Administrator Review',
        'Recovery Approved',
        'Handover Arranged',
        'Item Returned',
      ],
      default: 'Match Detected',
    },
    handoverLocation: { type: String, default: 'Founders Admin Office Room 104' },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    recoveryDate: { type: Date, default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Recovery =
  mongoose.models.Recovery || mongoose.model('Recovery', recoverySchema);

import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.Mixed, required: true, index: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    notificationType: {
      type: String,
      enum: [
        'potential_match',
        'similar_item',
        'verification_required',
        'verification_completed',
        'recovery_approved',
        'item_returned',
      ],
      required: true,
    },
    readStatus: { type: Boolean, default: false },
    targetPage: { type: String, default: 'notifications' },
    relatedId: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);

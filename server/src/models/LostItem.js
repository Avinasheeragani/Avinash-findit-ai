import mongoose from 'mongoose';

export const ITEM_CATEGORIES = [
  'Electronics',
  'Wallets',
  'Identity Cards',
  'Books',
  'Bags',
  'Keys',
  'Clothing',
  'Accessories',
  'Other',
];

const imageAnalysisSchema = new mongoose.Schema(
  {
    category: { type: String, default: 'Other' },
    color: { type: String, default: '' },
    object: { type: String, default: '' },
    features: { type: [String], default: [] },
    brand: { type: String, default: null },
    analysisMode: { type: String, enum: ['LIVE_AI', 'DEMO'], default: 'DEMO' },
    summary: { type: String, default: '' },
  },
  { _id: false }
);

const lostItemSchema = new mongoose.Schema(
  {
    itemName: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, enum: ITEM_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    imageUrl: { type: String, default: '' },
    imageAnalysis: { type: imageAnalysisSchema, default: () => ({}) },
    colour: { type: String, required: true, trim: true },
    brand: { type: String, default: '', trim: true },
    dateLost: { type: String, required: true },
    approximateTime: { type: String, default: '12:00' },
    location: { type: String, required: true, trim: true },
    latitude: { type: Number, default: 37.4275 },
    longitude: { type: Number, default: -122.1697 },
    hiddenIdentifyingCharacteristics: { type: String, required: true, trim: true },
    contactInfo: { type: String, default: '', trim: true },
    ownerId: { type: mongoose.Schema.Types.Mixed, required: true, index: true },
    ownerName: { type: String, default: '' },
    flagged: { type: Boolean, default: false },
    status: {
      type: String,
      enum: [
        'Report Submitted',
        'AI Analysis',
        'Potential Match Found',
        'Ownership Verification',
        'Administrator Review',
        'Recovery Approved',
        'Item Returned',
      ],
      default: 'Report Submitted',
    },
  },
  { timestamps: true }
);

export const LostItem = mongoose.models.LostItem || mongoose.model('LostItem', lostItemSchema);

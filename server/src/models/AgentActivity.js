import mongoose from 'mongoose';

const agentActivitySchema = new mongoose.Schema(
  {
    agentName: {
      type: String,
      enum: [
        'Image Detective',
        'Description Analyst',
        'Location Tracker',
        'Matching Detective',
        'Ownership Verification Agent',
        'Recovery Coordinator',
      ],
      required: true,
    },
    investigationId: { type: String, required: true, index: true },
    task: { type: String, required: true },
    inputSummary: { type: String, default: '' },
    outputSummary: { type: String, default: '' },
    status: {
      type: String,
      enum: ['started', 'processing', 'completed', 'failed'],
      default: 'completed',
    },
    mode: {
      type: String,
      enum: ['LIVE_AI', 'DEMO'],
      default: 'DEMO',
    },
    executionTimeMs: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const AgentActivity =
  mongoose.models.AgentActivity || mongoose.model('AgentActivity', agentActivitySchema);

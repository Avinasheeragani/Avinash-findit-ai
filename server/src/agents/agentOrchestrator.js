import crypto from 'crypto';
import { repos } from '../models/index.js';
import { emitGlobalEvent } from '../sockets/socketHandler.js';
import { runImageDetective } from './imageDetective.js';
import { runDescriptionAnalyst } from './descriptionAnalyst.js';
import { runLocationTracker } from './locationTracker.js';
import { runMatchingDetective } from './matchingDetective.js';
import { runVerificationAgent } from './verificationAgent.js';
import { runRecoveryCoordinator } from './recoveryCoordinator.js';
import { logger } from '../utils/logger.js';

async function recordAgentStep(investigationId, agentName, task, runnerFn) {
  emitGlobalEvent('agent:started', {
    investigationId,
    agentName,
    task,
    timestamp: new Date().toISOString(),
  });

  try {
    const result = await runnerFn();
    const activity = await repos.agentActivities.create({
      agentName: result.agentName || agentName,
      investigationId,
      task,
      inputSummary: result.inputSummary || '',
      outputSummary: result.outputSummary || '',
      status: 'completed',
      mode: result.mode || 'DEMO',
      executionTimeMs: result.executionTimeMs || 0,
    });

    emitGlobalEvent('agent:activity', activity);
    emitGlobalEvent('agent:completed', {
      investigationId,
      agentName: result.agentName || agentName,
      mode: result.mode || 'DEMO',
      outputSummary: result.outputSummary,
      executionTimeMs: result.executionTimeMs,
    });

    return result;
  } catch (err) {
    logger.error(`Agent ${agentName} failed`, err);
    const activity = await repos.agentActivities.create({
      agentName,
      investigationId,
      task,
      inputSummary: '',
      outputSummary: err.message || 'Execution failed',
      status: 'failed',
      mode: 'DEMO',
      executionTimeMs: 0,
    });
    emitGlobalEvent('agent:failed', activity);
    throw err;
  }
}

export async function orchestrateInvestigation({
  subjectItem,
  reportType,
  imageBase64,
  mimeType,
  weights,
}) {
  const investigationId = `INV-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  emitGlobalEvent('matching:started', {
    investigationId,
    reportType,
    itemId: String(subjectItem._id),
    itemName: subjectItem.itemName,
  });

  const candidatePool =
    reportType === 'lost'
      ? await repos.foundItems.find({ flagged: false })
      : await repos.lostItems.find({ flagged: false });

  const sharedContext = {
    investigationId,
    subjectItem,
    reportType,
    imageBase64,
    mimeType,
    candidatePool,
    weights,
  };

  // Step 2: Image Detective
  const imageResult = await recordAgentStep(
    investigationId,
    'Image Detective',
    `Analyze image for ${subjectItem.itemName}`,
    () => runImageDetective(sharedContext)
  );
  sharedContext.imageAnalysis = imageResult.output;

  if (reportType === 'lost') {
    await repos.lostItems.findByIdAndUpdate(subjectItem._id, {
      imageAnalysis: imageResult.output,
      status: 'AI Analysis',
    });
  } else {
    await repos.foundItems.findByIdAndUpdate(subjectItem._id, {
      imageAnalysis: imageResult.output,
      status: 'AI Analysis',
    });
  }
  sharedContext.subjectItem = {
    ...subjectItem,
    imageAnalysis: imageResult.output,
  };

  // Step 3: Description Analyst
  const descResult = await recordAgentStep(
    investigationId,
    'Description Analyst',
    `Extract keywords & traits for ${subjectItem.itemName}`,
    () => runDescriptionAnalyst(sharedContext)
  );
  sharedContext.descriptionAnalysis = descResult.output;

  // Step 4: Location Tracker
  const locResult = await recordAgentStep(
    investigationId,
    'Location Tracker',
    `Compare campus coordinates from ${subjectItem.location}`,
    () => runLocationTracker(sharedContext)
  );
  sharedContext.locationAnalysis = locResult.output;

  // Step 5-7: Matching Detective
  const matchResult = await recordAgentStep(
    investigationId,
    'Matching Detective',
    `Compute weighted confidence matches for ${subjectItem.itemName}`,
    () => runMatchingDetective(sharedContext)
  );
  const matches = matchResult.output.matches || [];
  const topMatch = matches[0] || null;

  if (topMatch) {
    const lostItem =
      reportType === 'lost'
        ? sharedContext.subjectItem
        : await repos.lostItems.findById(topMatch.lostItemId);
    const foundItem =
      reportType === 'found'
        ? sharedContext.subjectItem
        : await repos.foundItems.findById(topMatch.foundItemId);

    sharedContext.topMatch = topMatch;
    sharedContext.lostItem = lostItem;
    sharedContext.foundItem = foundItem;

    if (lostItem) {
      await repos.lostItems.findByIdAndUpdate(lostItem._id, { status: 'Potential Match Found' });
    }
    if (foundItem) {
      await repos.foundItems.findByIdAndUpdate(foundItem._id, { status: 'Potential Match Found' });
    }

    // Step 8: Ownership Verification Agent
    await recordAgentStep(
      investigationId,
      'Ownership Verification Agent',
      `Prepare private ownership challenge for ${lostItem?.itemName || 'candidate match'}`,
      () => runVerificationAgent(sharedContext)
    );

    // Step 9-10: Recovery Coordinator
    await recordAgentStep(
      investigationId,
      'Recovery Coordinator',
      `Dispatch match alert & initialize recovery case`,
      () => runRecoveryCoordinator(sharedContext)
    );
  }

  emitGlobalEvent('matching:completed', {
    investigationId,
    itemId: String(subjectItem._id),
    matchCount: matches.length,
    topConfidence: topMatch?.overallConfidenceScore || 0,
  });

  return {
    investigationId,
    imageAnalysis: imageResult.output,
    descriptionAnalysis: descResult.output,
    locationAnalysis: locResult.output,
    matches,
  };
}

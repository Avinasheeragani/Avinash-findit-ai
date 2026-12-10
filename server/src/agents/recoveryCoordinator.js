import { createNotification } from '../services/notificationService.js';
import { createOrUpdateRecovery } from '../services/recoveryService.js';

export async function runRecoveryCoordinator(context) {
  const start = Date.now();
  const { topMatch, lostItem, foundItem, reportType } = context;

  if (!topMatch || !lostItem || !foundItem) {
    return {
      agentName: 'Recovery Coordinator',
      mode: 'DEMO',
      executionTimeMs: Date.now() - start,
      output: { coordinated: false },
      inputSummary: 'No active match pair',
      outputSummary: 'Registered report in active campus recovery watch queue.',
    };
  }

  const recovery = await createOrUpdateRecovery({
    match: topMatch,
    lostItem,
    foundItem,
    recoveryStatus: 'Owner Notified',
    notes: `Coordinated initial match alert (${topMatch.overallConfidenceScore}% confidence).`,
  });

  await createNotification({
    userId: String(lostItem.ownerId),
    title:
      reportType === 'found'
        ? `New Similar Item Found: ${foundItem.itemName}`
        : `Potential Match Found: ${lostItem.itemName}`,
    message: `Matching Detective found a ${topMatch.overallConfidenceScore}% match near ${foundItem.location}. Complete ownership verification to proceed.`,
    notificationType: reportType === 'found' ? 'similar_item' : 'potential_match',
    targetPage: 'find-item',
    relatedId: String(topMatch._id),
    notifyAdmins: true,
  });

  return {
    agentName: 'Recovery Coordinator',
    mode: 'DEMO',
    executionTimeMs: Date.now() - start,
    output: { coordinated: true, recoveryId: String(recovery._id) },
    inputSummary: `Match ${String(topMatch._id)} (${topMatch.overallConfidenceScore}%)`,
    outputSummary: `Notified owner and created recovery record at ${recovery.handoverLocation}.`,
  };
}
